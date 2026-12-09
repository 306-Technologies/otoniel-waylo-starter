import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { z } from "@medusajs/framework/zod"
import type { SourceVariant } from "../../../import/types"
import { shown } from "../../../import/values"
import { type CopiedImages, IMPORTED_IMAGES } from "./copy-catalog-images"
import type { LoadedRow } from "./load-import-row"
import { keyOf, optionKey, variantFields, variantOptions } from "./product-shapes"

const Existing = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    description: z.string().nullable(),
    metadata: z.record(z.string(), z.unknown()).nullable(),
    images: z.array(z.object({ id: z.string(), url: z.string() })).nullable(),
    categories: z.array(z.object({ id: z.string() })).nullable(),
    tags: z.array(z.object({ id: z.string() })).nullable(),
    sales_channels: z.array(z.object({ id: z.string() })).nullable(),
    options: z.array(z.object({ title: z.string(), values: z.array(z.object({ value: z.string() })).nullable() })).nullable(),
    variants: z
      .array(
        z.object({
          id: z.string(),
          sku: z.string().nullable(),
          title: z.string(),
          barcode: z.string().nullable(),
          manage_inventory: z.boolean(),
          allow_backorder: z.boolean(),
          weight: z.coerce.number().nullable(),
          options: z
            .array(z.object({ value: z.string(), option: z.object({ title: z.string() }).nullable() }))
            .nullable(),
        }),
      )
      .nullable(),
  }),
)

type ProductFields = {
  id: string
  title: string
  description: string | null
  images: { id?: string; url: string }[]
  category_ids: string[]
  tag_ids: string[]
  metadata: Record<string, unknown>
}

type VariantFields = ReturnType<typeof variantFields> & { id: string }

export type UpdatePlan = {
  product_id: string
  product: ProductFields
  previous_product: ProductFields
  variant_updates: VariantFields[]
  previous_variants: (Omit<VariantFields, "weight" | "barcode"> & { barcode: string | null; weight: number | null })[]
  new_variants: (ReturnType<typeof variantFields> & { sku?: string; options: Record<string, string>; amount: number; key: string })[]
  link_sales_channel: string | null
  variant_ids: { key: string; id: string }[]
}

// Works out the whole update before anything is written: variants are matched by SKU, or by their option values
// when they have none, and a new option value on an existing product is refused here rather than after a write.
export const planCatalogUpdateStep = createStep(
  "plan-catalog-update",
  async (input: { row: LoadedRow; category_ids: string[]; tag_ids: string[]; images: CopiedImages }, { container }) => {
    const { product, sales_channel_id } = input.row
    const productId = input.row.product_id
    if (!productId) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "There is no product to update")
    }
    const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
      entity: "product",
      fields: [
        "id", "title", "description", "metadata", "images.id", "images.url", "categories.id", "tags.id", "sales_channels.id",
        "options.title", "options.values.value", "variants.id", "variants.sku", "variants.title", "variants.barcode",
        "variants.manage_inventory", "variants.allow_backorder", "variants.weight", "variants.options.value",
        "variants.options.option.title",
      ],
      filters: { id: productId },
    })
    const [existing] = Existing.parse(data)
    if (!existing) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product ${productId} was not found`)
    }
    const variants = existing.variants ?? []
    const idByKey = new Map<string, string>()
    for (const variant of variants) {
      if (variant.sku) {
        idByKey.set(variant.sku, variant.id)
      }
      const options = Object.fromEntries(
        (variant.options ?? []).flatMap(({ value, option }) => (option ? [[option.title, value]] : [])),
      )
      if (!idByKey.has(optionKey(options))) {
        idByKey.set(optionKey(options), variant.id)
      }
    }
    const idOf = (variant: SourceVariant) => idByKey.get(keyOf(product, variant))
    const known = new Map((existing.options ?? []).map(({ title, values }) => [title, new Set((values ?? []).map(({ value }) => value))]))
    const fresh = product.variants.filter((variant) => !idOf(variant))
    for (const variant of fresh) {
      for (const [title, value] of Object.entries(variantOptions(product, variant))) {
        if (!known.get(title)?.has(value)) {
          throw new MedusaError(
            MedusaError.Types.INVALID_DATA,
            `The option value ${shown(title)}: ${shown(value)} isn't on the existing product; add it in the admin, then import again`,
          )
        }
      }
    }
    const existingImages = (existing.images ?? []).map(({ id, url }) => ({ id, url }))
    const knownUrls = new Set(existingImages.map(({ url }) => url))
    const matched = product.variants.flatMap((variant) => {
      const id = idOf(variant)
      return id ? [{ id, ...variantFields(variant) }] : []
    })
    const plan: UpdatePlan = {
      product_id: productId,
      product: {
        id: productId,
        title: product.title,
        description: product.description,
        images: [...existingImages, ...input.images.urls.filter((url) => !knownUrls.has(url)).map((url) => ({ url }))],
        category_ids: [...new Set([...(existing.categories ?? []).map(({ id }) => id), ...input.category_ids])],
        tag_ids: [...new Set([...(existing.tags ?? []).map(({ id }) => id), ...input.tag_ids])],
        metadata: { ...(existing.metadata ?? {}), [IMPORTED_IMAGES]: input.images.imported },
      },
      previous_product: {
        id: productId,
        title: existing.title,
        description: existing.description,
        images: existingImages,
        category_ids: (existing.categories ?? []).map(({ id }) => id),
        tag_ids: (existing.tags ?? []).map(({ id }) => id),
        // Medusa merges metadata on update and only deletes a key set to "", so a key the product didn't have is
        // cleared that way when the update is undone.
        metadata: { ...(existing.metadata ?? {}), [IMPORTED_IMAGES]: existing.metadata?.[IMPORTED_IMAGES] ?? "" },
      },
      variant_updates: matched,
      previous_variants: variants
        .filter(({ id }) => matched.some((update) => update.id === id))
        .map(({ id, title, barcode, manage_inventory, allow_backorder, weight }) => ({
          id, title, barcode, manage_inventory, allow_backorder, weight,
        })),
      new_variants: fresh.map((variant) => ({
        ...variantFields(variant),
        sku: variant.sku ?? undefined,
        options: variantOptions(product, variant),
        amount: variant.price,
        key: keyOf(product, variant),
      })),
      link_sales_channel: (existing.sales_channels ?? []).some(({ id }) => id === sales_channel_id) ? null : sales_channel_id,
      variant_ids: product.variants.flatMap((variant) => {
        const id = idOf(variant)
        return id ? [{ key: keyOf(product, variant), id }] : []
      }),
    }
    return new StepResponse(plan)
  },
)
