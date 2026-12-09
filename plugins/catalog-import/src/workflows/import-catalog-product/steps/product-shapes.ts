import type { SourceProduct, SourceVariant } from "../../../import/types"

// A product without options still needs one in Medusa; the admin uses the same default.
export const DEFAULT_OPTION = { title: "Default option", values: ["Default option value"] }

export const optionsOf = (product: SourceProduct) => (product.options.length ? product.options : [DEFAULT_OPTION])

export const variantOptions = (product: SourceProduct, variant: SourceVariant): Record<string, string> =>
  product.options.length ? variant.options : { [DEFAULT_OPTION.title]: DEFAULT_OPTION.values[0] }

// A variant without a SKU is matched by its option values, the same for an existing variant and an imported one.
export const optionKey = (options: Record<string, string>): string =>
  JSON.stringify(Object.entries(options).sort(([a], [b]) => a.localeCompare(b)))

export const variantFields = (variant: SourceVariant) => ({
  title: variant.title,
  barcode: variant.barcode ?? undefined,
  manage_inventory: variant.manage_inventory,
  allow_backorder: variant.allow_backorder,
  ...(variant.weight === null ? {} : { weight: variant.weight }),
})

export type Saved = {
  product_id: string
  outcome: "created" | "updated"
  variant_ids: { key: string; id: string }[]
}

export const keyOf = (product: SourceProduct, variant: SourceVariant) => variant.sku ?? optionKey(variantOptions(product, variant))
