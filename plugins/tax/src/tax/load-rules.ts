import type { RemoteQueryFunction, TaxTypes } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import type { AppliesTo, NetContent, ProductTargets, TaxMeasure, TaxMethod, TaxRuleInput, VolumeTier } from "./types"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

const ids = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .map((entry) => (isRecord(entry) && typeof entry.id === "string" ? entry.id : undefined))
        .filter((id): id is string => Boolean(id))
    : []

const strings = (value: unknown): string[] | undefined =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : undefined

export const toAppliesTo = (value: unknown): AppliesTo | null =>
  isRecord(value)
    ? {
        product_ids: strings(value.product_ids),
        product_type_ids: strings(value.product_type_ids),
        category_ids: strings(value.category_ids),
        tag_ids: strings(value.tag_ids),
      }
    : null

// Stored as `{ tiers: [...] }`.
export const toTiers = (value: unknown): VolumeTier[] | null =>
  isRecord(value) && Array.isArray(value.tiers)
    ? value.tiers
        .filter(isRecord)
        .map((tier) => ({ min_quantity: Number(tier.min_quantity), amount: Number(tier.amount) }))
        .filter((tier) => Number.isFinite(tier.min_quantity) && Number.isFinite(tier.amount))
    : null

const numberOrNull = (value: unknown) => (value === null || value === undefined ? null : Number(value))

const METHODS: TaxMethod[] = ["percentage", "flat", "per_unit", "volume", "per_measure"]

const isMethod = (value: unknown): value is TaxMethod => METHODS.some((method) => method === value)

export const toMeasure = (value: unknown): TaxMeasure | null =>
  value === "weight" || value === "volume" ? value : null

export const toRule = (row: unknown): TaxRuleInput => {
  if (
    !isRecord(row) ||
    typeof row.id !== "string" ||
    typeof row.name !== "string" ||
    typeof row.code !== "string" ||
    !isMethod(row.method)
  ) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "A tax rule row is missing its id, name, code or method")
  }
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    method: row.method,
    rate: numberOrNull(row.rate),
    amount: numberOrNull(row.amount),
    currency_code: typeof row.currency_code === "string" ? row.currency_code : null,
    volume_tiers: toTiers(row.volume_tiers),
    measure: toMeasure(row.measure),
    measure_quantity: numberOrNull(row.measure_quantity),
    applies_to: toAppliesTo(row.applies_to),
    priority: typeof row.priority === "number" ? row.priority : 0,
  }
}

// The tax regions Medusa picks for the address: the country's, and the
// province's when there is one. Rules on either apply.
export async function loadRulesForAddress(
  query: RemoteQueryFunction,
  address: TaxTypes.TaxCalculationContext["address"]
): Promise<TaxRuleInput[]> {
  const country = address.country_code.toLowerCase()
  const province = address.province_code?.toLowerCase() ?? null
  const { data: regions } = await query.graph({
    entity: "tax_region",
    fields: ["id", "province_code"],
    filters: { country_code: country },
  })
  const regionIds = regions
    .filter(isRecord)
    .filter((region) => region.province_code === null || (province !== null && region.province_code === province))
    .map((region) => region.id)
    .filter((id): id is string => typeof id === "string")
  if (!regionIds.length) {
    return []
  }

  const { data } = await query.graph({
    entity: "tax_rule",
    fields: [
      "id",
      "name",
      "code",
      "method",
      "rate",
      "amount",
      "currency_code",
      "volume_tiers",
      "measure",
      "measure_quantity",
      "applies_to",
      "priority",
    ],
    filters: { tax_region_id: regionIds },
  })
  return data.map(toRule)
}

const positiveOrNull = (value: unknown): number | null => {
  const parsed = numberOrNull(value)
  return parsed !== null && Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

export type GraphQuery = {
  graph: (config: { entity: string; fields: string[]; filters: Record<string, unknown> }) => Promise<{ data: unknown[] }>
}

const variantIdsById = (rows: unknown[]): [string, string][] =>
  rows.flatMap((row) =>
    isRecord(row) && typeof row.id === "string" && typeof row.variant_id === "string" ? [[row.id, row.variant_id]] : []
  )

async function lineItemVariants(query: GraphQuery, entity: string, ids: string[]): Promise<[string, string][]> {
  if (!ids.length) {
    return []
  }
  const { data } = await query.graph({ entity, fields: ["id", "variant_id"], filters: { id: ids } })
  return variantIdsById(data)
}

// Medusa passes tax providers an item id, not a variant: a cart line item
// (`cali_`), an order line item (`ordli_`), or for storefront prices the
// variant itself (`variant_`). Other ids, such as custom items, resolve to none.
async function loadLineVariants(query: GraphQuery, lineIds: string[]): Promise<Map<string, string>> {
  const byPrefix = (prefix: string) => lineIds.filter((id) => id.startsWith(prefix))
  const [cartItems, orderItems] = await Promise.all([
    lineItemVariants(query, "line_items", byPrefix("cali_")),
    lineItemVariants(query, "order_line_item", byPrefix("ordli_")),
  ])
  const variants = byPrefix("variant_").map((id): [string, string] => [id, id])
  return new Map([...cartItems, ...orderItems, ...variants])
}

// The net content of each line's variant, by item id. Lines whose variant has
// none are left out.
export async function loadNetContent(query: GraphQuery, lineIds: string[]): Promise<Map<string, NetContent>> {
  const contents = new Map<string, NetContent>()
  if (!lineIds.length) {
    return contents
  }
  const variants = await loadLineVariants(query, lineIds)
  if (!variants.size) {
    return contents
  }
  const { data } = await query.graph({
    entity: "variant_measure",
    fields: ["variant_id", "net_weight", "net_volume"],
    filters: { variant_id: [...new Set(variants.values())] },
  })
  const byVariant = new Map<string, NetContent>()
  for (const row of data) {
    if (isRecord(row) && typeof row.variant_id === "string") {
      byVariant.set(row.variant_id, {
        net_weight: positiveOrNull(row.net_weight),
        net_volume: positiveOrNull(row.net_volume),
      })
    }
  }
  for (const [lineId, variantId] of variants) {
    const content = byVariant.get(variantId)
    if (content) {
      contents.set(lineId, content)
    }
  }
  return contents
}

export async function loadProductTargets(
  query: RemoteQueryFunction,
  productIds: string[]
): Promise<Map<string, ProductTargets>> {
  const targets = new Map<string, ProductTargets>()
  if (!productIds.length) {
    return targets
  }
  const { data } = await query.graph({
    entity: "product",
    fields: ["id", "type_id", "categories.id", "tags.id"],
    filters: { id: productIds },
  })
  for (const product of data) {
    if (!isRecord(product) || typeof product.id !== "string") {
      continue
    }
    targets.set(product.id, {
      type_id: typeof product.type_id === "string" ? product.type_id : null,
      category_ids: ids(product.categories),
      tag_ids: ids(product.tags),
    })
  }
  return targets
}
