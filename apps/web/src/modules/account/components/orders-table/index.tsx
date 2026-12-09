import { cn } from "@waylo-commerce/ui/lib/utils"
import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import { getProductsById } from "@/lib/data/products"
import { convertToLocale } from "@/lib/util/money"
import { placedByName } from "@/lib/util/order-row"
import { orderLimit } from "@/lib/util/product-stock"
import ItemThumbs from "@/modules/account/components/item-thumbs"
import OrderStatusBadge from "@/modules/account/components/order-status-badge"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import type { CompanyOrder } from "@/types"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { useState } from "react"
import { toast } from "sonner"

const BUTTON =
  "rounded-xl border border-input bg-card px-2.5 py-1 text-ui font-semibold outline-none transition-colors hover:bg-muted focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50"
const TH = "py-2 pr-4 font-medium"
const TD = "py-3 pr-4"

/**
 * Adds an order's items to the cart again at today's prices. Variants that are gone or out of
 * stock are skipped, and quantities are capped at what's in stock.
 */
export const useReorder = (regionId: string | undefined) => {
  const [pending, setPending] = useState<string | null>(null)

  const reorder = async (order: CompanyOrder) => {
    if (!regionId) return
    const items = order.items.flatMap((item) =>
      item.product_id && item.variant_id
        ? [{ ...item, productId: item.product_id, variantId: item.variant_id }]
        : []
    )
    setPending(order.id)
    try {
      const products = await getProductsById({
        ids: [...new Set(items.map((item) => item.productId))],
        regionId,
      })
      const lineItems = items.flatMap((item) => {
        const product = products.find(({ id }) => id === item.productId)
        const variant = product?.variants?.find(
          ({ id }) => id === item.variantId
        )
        const quantity = variant
          ? Math.min(item.quantity, orderLimit(variant))
          : 0
        return product && variant && quantity > 0
          ? [{ productVariant: { ...variant, product }, quantity }]
          : []
      })
      if (!lineItems.length) {
        toast.error("Nothing from this order is available any more")
        return
      }
      addToCartEventBus.emitCartAdd({ lineItems, regionId })
    } catch {
      toast.error("Couldn't reorder. Try again in a moment.")
    } finally {
      setPending(null)
    }
  }

  return { reorder, pending }
}

/**
 * The account order table (Figma "Account page · Workshop"): number, date, items, total, status,
 * Reorder and Details. The Orders page adds the PO number and who placed it.
 */
const OrdersTable = ({
  orders,
  regionId,
  canShop,
  customerId,
  showPurchaseDetails = false,
}: {
  orders: CompanyOrder[]
  regionId: string | undefined
  /** Without the `shop` permission checkout is refused, so there's no Reorder. */
  canShop: boolean
  /** The signed-in buyer. Order details only open for their own orders. */
  customerId: string
  /** The PO number and Placed by columns. */
  showPurchaseDetails?: boolean
}) => {
  const { reorder, pending } = useReorder(regionId)

  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table
        className={cn(
          "w-full text-ui",
          showPurchaseDetails ? "min-w-[70rem]" : "min-w-[55rem]"
        )}
      >
        <thead>
          <tr className="border-b border-border text-left font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
            <th className={cn(TH, "w-20")}>Order</th>
            {showPurchaseDetails && <th className={cn(TH, "w-40")}>PO number</th>}
            <th className={TH}>Placed</th>
            {showPurchaseDetails && <th className={cn(TH, "w-44")}>Placed by</th>}
            <th className={cn(TH, "w-48")}>Items</th>
            <th className={cn(TH, "w-28 text-right")}>Total</th>
            <th className={cn(TH, "w-32")}>Status</th>
            <th className="w-44 py-2">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr
              key={order.id}
              className="border-b border-border last:border-0"
              data-testid="order-row"
            >
              <td className={cn(TD, "font-mono font-medium")}>
                #{order.display_id}
              </td>
              {showPurchaseDetails && (
                <td className={cn(TD, "font-mono")}>
                  {order.po_number ?? (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
              )}
              <td className={cn(TD, "whitespace-nowrap")}>
                {formatDateAndTime(order.created_at)}
              </td>
              {showPurchaseDetails && (
                <td className={cn(TD, "truncate")}>
                  {placedByName(order.placed_by)}
                </td>
              )}
              <td className={TD}>
                <span className="flex items-center gap-2.5 whitespace-nowrap text-muted-foreground">
                  <ItemThumbs items={order.items} />
                  {order.item_count} {order.item_count === 1 ? "item" : "items"}
                </span>
              </td>
              <td className={cn(TD, "whitespace-nowrap text-right font-semibold")}>
                {convertToLocale({
                  amount: order.total,
                  currency_code: order.currency_code,
                })}
              </td>
              <td className={TD}>
                <OrderStatusBadge order={order} />
              </td>
              <td className="py-3">
                <span className="flex justify-end gap-1.5">
                  {canShop && (
                    <button
                      type="button"
                      onClick={() => reorder(order)}
                      disabled={pending === order.id}
                      className={BUTTON}
                    >
                      Reorder
                    </button>
                  )}
                  {order.placed_by?.id === customerId && (
                    <LocalizedClientLink
                      href={`/account/orders/details/${order.id}`}
                      className={BUTTON}
                    >
                      Details
                    </LocalizedClientLink>
                  )}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default OrdersTable
