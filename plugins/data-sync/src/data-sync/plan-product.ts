import { MedusaError } from "@medusajs/framework/utils"
import type { SyncProductItem, SyncProductVariant } from "../schemas/data-sync/sync-products.schema"
import { contentHash } from "./content-hash"
import type { StoredReference } from "./source-references"

export const DEFAULT_OPTION = { title: "Default option", values: ["Default option value"] }

export type ExistingProduct = {
  id: string
  options: { title: string; values: string[] }[]
  variant_ids: string[]
}

// Variants are created with an empty price set; prices come through the prices route.
type Price = { currency_code: string; amount: number }

type VariantFields = {
  title: string
  sku: string | null
  barcode: string | null
  manage_inventory: boolean
  allow_backorder: boolean
  weight: number | null
  options: Record<string, string>
}

export type ProductCreate = {
  title: string
  handle?: string
  description: string | null
  status: "draft" | "published"
  options: { title: string; values: string[] }[]
  variants: (VariantFields & { prices: Price[] })[]
  sales_channels: { id: string }[]
  shipping_profile_id?: string
}

export type ProductUpdate = {
  id: string
  title: string
  handle?: string
  description: string | null
  status?: "draft" | "published"
}

export type ProductSyncPlan = {
  action: "create" | "update" | "unchanged"
  product_id: string | null
  content_hash: string
  create: ProductCreate | null
  update: ProductUpdate | null
  variant_updates: (VariantFields & { id: string })[]
  new_variants: (VariantFields & { product_id: string; prices: Price[] })[]
  variants: { source_id: string; option_key: string; content_hash: string }[]
}

export type PlanProductInput = {
  item: SyncProductItem
  product_ref: StoredReference | undefined
  variant_refs: Map<string, StoredReference>
  existing: ExistingProduct | null
  defaults: { sales_channel_id: string | null; shipping_profile_id: string | null }
}

export const optionKey = (options: Record<string, string>): string =>
  JSON.stringify(Object.entries(options).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))

// Sales channels and shipping profile are used on create only, so they don't count as a change.
export const productHash = ({ sales_channel_ids: _channels, shipping_profile_id: _profile, ...item }: SyncProductItem): string =>
  contentHash(item)

const productOptions = (item: SyncProductItem) => (item.options.length ? item.options : [DEFAULT_OPTION])

const variantOptions = (item: SyncProductItem, variant: SyncProductVariant): Record<string, string> =>
  item.options.length ? variant.options : { [DEFAULT_OPTION.title]: DEFAULT_OPTION.values[0] }

const variantFields = (item: SyncProductItem, variant: SyncProductVariant): VariantFields => ({
  title: variant.title,
  sku: variant.sku,
  barcode: variant.barcode,
  manage_inventory: variant.manage_inventory,
  allow_backorder: variant.allow_backorder,
  weight: variant.weight,
  options: variantOptions(item, variant),
})

function assertOptionsFit(item: SyncProductItem, existing: ExistingProduct) {
  const known = new Map(existing.options.map(({ title, values }) => [title, new Set(values)]))
  const titles = new Set(productOptions(item).map(({ title }) => title))
  const extra = existing.options.filter(({ title }) => !titles.has(title)).map(({ title }) => title)
  if (extra.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `The product has options this item doesn't give: ${extra.join(", ")}. Send every option the product has`,
    )
  }
  for (const { title, values } of productOptions(item)) {
    const missing = values.filter((value) => !known.get(title)?.has(value))
    if (missing.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `The product has no option value ${title}: ${missing.join(", ")}. Add it to the product, then sync again`,
      )
    }
  }
}

export function planProductSync(input: PlanProductInput): ProductSyncPlan {
  const { item, existing } = input
  const hash = productHash(item)
  const variants = item.variants.map((variant) => ({
    source_id: variant.source_id,
    option_key: optionKey(variantOptions(item, variant)),
    content_hash: contentHash(variant),
  }))
  const empty = { create: null, update: null, variant_updates: [], new_variants: [], variants, content_hash: hash }

  if (!existing) {
    const salesChannels = item.sales_channel_ids ?? (input.defaults.sales_channel_id ? [input.defaults.sales_channel_id] : [])
    const shippingProfileId = item.shipping_profile_id ?? input.defaults.shipping_profile_id ?? undefined
    return {
      ...empty,
      action: "create",
      product_id: null,
      create: {
        title: item.title,
        ...(item.handle ? { handle: item.handle } : {}),
        description: item.description,
        status: item.status ?? "draft",
        options: productOptions(item),
        variants: item.variants.map((variant) => ({ ...variantFields(item, variant), prices: [] })),
        sales_channels: salesChannels.map((id) => ({ id })),
        ...(shippingProfileId ? { shipping_profile_id: shippingProfileId } : {}),
      },
    }
  }

  assertOptionsFit(item, existing)
  const owned = new Set(existing.variant_ids)
  const matchedRef = (variant: SyncProductVariant) => {
    const ref = input.variant_refs.get(variant.source_id)
    return ref && owned.has(ref.entity_id) ? ref : null
  }
  const allMatched = item.variants.every((variant) => matchedRef(variant))
  if (input.product_ref?.content_hash === hash && allMatched) {
    return { ...empty, action: "unchanged", product_id: existing.id }
  }
  const hashOf = new Map(variants.map(({ source_id, content_hash }) => [source_id, content_hash]))
  return {
    ...empty,
    action: "update",
    product_id: existing.id,
    update: {
      id: existing.id,
      title: item.title,
      ...(item.handle ? { handle: item.handle } : {}),
      description: item.description,
      ...(item.status ? { status: item.status } : {}),
    },
    variant_updates: item.variants.flatMap((variant) => {
      const ref = matchedRef(variant)
      return ref && ref.content_hash !== hashOf.get(variant.source_id) ? [{ ...variantFields(item, variant), id: ref.entity_id }] : []
    }),
    new_variants: item.variants
      .filter((variant) => !matchedRef(variant))
      .map((variant) => ({ ...variantFields(item, variant), product_id: existing.id, prices: [] })),
  }
}

export function pairVariants(
  plan: Pick<ProductSyncPlan, "variants">,
  current: { id: string; options: Record<string, string> }[],
): { source_id: string; id: string; content_hash: string }[] {
  const byKey = new Map(current.map(({ id, options }) => [optionKey(options), id]))
  return plan.variants.map(({ source_id, option_key, content_hash }) => {
    const id = byKey.get(option_key)
    if (!id) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `Variant ${source_id} was not saved`)
    }
    return { source_id, id, content_hash }
  })
}
