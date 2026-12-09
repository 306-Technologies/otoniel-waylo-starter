import type { FieldHook, PayloadRequest } from "payload"

import { MAX_QUICK_ORDER_VARIANTS, VARIANT_ID_PATTERN } from "../content-rules"
import { catalogPicker, handleFromPick } from "./catalog-refs"
import { defineBlock } from "./shared"

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const pickedProductId = (siblingData: unknown): number | null => {
  const value = isRecord(siblingData) ? siblingData.product : undefined
  if (typeof value === "number") return value
  return isRecord(value) && typeof value.id === "number" ? value.id : null
}

// The variant ids of the picked product, from the synced catalog.
async function variantIdsOf(
  req: PayloadRequest,
  productId: number,
): Promise<Set<string>> {
  const product = await req.payload.findByID({
    collection: "catalog-products",
    id: productId,
    depth: 0,
    req,
    overrideAccess: true,
    select: { variants: true },
  })
  const variants = Array.isArray(product.variants) ? product.variants : []
  return new Set(
    variants
      .map((variant) => variant.medusaId)
      .filter((id): id is string => typeof id === "string"),
  )
}

// Keeps only ids of the picked product's variants, in the editor's order, without repeats. A
// product change clears picks from the old product; a variant deleted since is dropped on save.
const keepProductVariants: FieldHook = async ({ value, siblingData, req }) => {
  if (!Array.isArray(value) || !value.length) return []
  const productId = pickedProductId(siblingData)
  if (productId === null) return []
  const known = await variantIdsOf(req, productId)
  return [...new Set(value)].filter(
    (id): id is string => typeof id === "string" && known.has(id),
  )
}

// One product with a variant table (Figma "Block 05 · Quick order"). Editors pick the product
// and, optionally, the variants shown first; prices and stock always come from Medusa.
export const QuickOrderBlock = defineBlock({
  slug: "quickOrder",
  dbName: "pages_blocks_quick_order",
  interfaceName: "QuickOrderBlock",
  labels: { singular: "Quick order", plural: "Quick orders" },
  fields: [
    {
      name: "heading",
      type: "text",
      admin: {
        description:
          "Optional heading above the block. The product title is always shown.",
      },
    },
    catalogPicker(
      {
        name: "product",
        type: "relationship",
        relationTo: "catalog-products",
        required: true,
      },
      (value: unknown) =>
        value === null || value === undefined ? "Pick a product." : true,
    ),
    {
      // Filled from `product` (catalog-refs.ts).
      name: "productHandle",
      type: "text",
      admin: { hidden: true },
      hooks: {
        beforeValidate: [
          handleFromPick({
            collection: "catalog-products",
            pickField: "product",
          }),
        ],
        afterRead: [
          handleFromPick({
            collection: "catalog-products",
            pickField: "product",
          }),
        ],
      },
    },
    {
      name: "variantIds",
      label: "Variants shown first",
      type: "text",
      hasMany: true,
      maxRows: MAX_QUICK_ORDER_VARIANTS,
      admin: {
        description: `Optional, up to ${MAX_QUICK_ORDER_VARIANTS}, in display order. Leave empty to show the first 10. Buyers can still filter and search every variant.`,
        components: {
          Field: "/payload/components/variant-picker#VariantPicker",
        },
      },
      validate: (value: unknown) => {
        if (value === null || value === undefined) return true
        if (!Array.isArray(value)) return "Pick variants from the list."
        if (value.length > MAX_QUICK_ORDER_VARIANTS) {
          return `Pick at most ${MAX_QUICK_ORDER_VARIANTS} variants.`
        }
        return value.every(
          (id) => typeof id === "string" && VARIANT_ID_PATTERN.test(id),
        )
          ? true
          : "Pick variants from the list."
      },
      hooks: {
        beforeValidate: [keepProductVariants],
        // Saved empty means the first 10, so always return a list.
        afterRead: [({ value }) => (Array.isArray(value) ? value : [])],
      },
    },
  ],
})
