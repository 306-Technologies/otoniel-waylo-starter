import type { HttpTypes } from "@medusajs/types"

// Untracked or backorderable stock can't run out, and a missing count is unknown, not zero.
export const productStock = (
  product: HttpTypes.StoreProduct,
): number | null => {
  const variants = product.variants ?? []
  const countable = variants.every(
    (variant) =>
      variant.manage_inventory &&
      !variant.allow_backorder &&
      typeof variant.inventory_quantity === "number",
  )
  if (!variants.length || !countable) {
    return null
  }

  return variants.reduce(
    (acc, variant) => acc + (variant.inventory_quantity ?? 0),
    0,
  )
}

/**
 * The most of one variant a buyer can add: none when it's out of stock without backorders,
 * else up to the stock, or no limit when stock isn't tracked, backorders are allowed or the
 * stock fields weren't fetched. The cart checks it again.
 */
export const orderLimit = (variant: HttpTypes.StoreProductVariant): number => {
  if (!variant.manage_inventory || variant.allow_backorder) return 9999
  return Math.max(0, variant.inventory_quantity ?? 0)
}
