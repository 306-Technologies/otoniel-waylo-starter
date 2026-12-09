import type { HttpTypes } from "@medusajs/types"

import GroupedLayout from "./grouped-layout"
import TableLayout from "./table-layout"

/**
 * Above this many variants a product gets the grouped list (search, a filter per option,
 * collapsible groups); at or below it, every variant fits in one table.
 */
export const TABLE_MAX_VARIANTS = 9

/**
 * The product page's buy box (Figma "Block 14 · Product buy box"). `product` brings the
 * images, options and copy; `pricedProduct` the buyer's prices and stock per variant.
 */
export default function BuyBox({
  product,
  pricedProduct,
  region,
}: {
  product: HttpTypes.StoreProduct
  pricedProduct: HttpTypes.StoreProduct | null
  region: HttpTypes.StoreRegion
}) {
  // The product already carries the buyer's prices and stock; the priced copy fills any gap.
  const priced = new Map(
    (pricedProduct?.variants ?? []).map((variant) => [variant.id, variant])
  )
  const variants = (product.variants ?? []).map((variant) => {
    const match = priced.get(variant.id)
    return {
      ...variant,
      calculated_price: variant.calculated_price ?? match?.calculated_price,
      inventory_quantity:
        variant.inventory_quantity ?? match?.inventory_quantity,
    }
  })
  const Layout =
    variants.length > TABLE_MAX_VARIANTS ? GroupedLayout : TableLayout
  return <Layout product={product} variants={variants} region={region} />
}
