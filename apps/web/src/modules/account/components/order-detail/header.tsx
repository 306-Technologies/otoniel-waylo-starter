import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import { placedByName, toOrderRow } from "@/lib/util/order-row"
import OrderStatusBadge from "@/modules/account/components/order-status-badge"
import { useReorder } from "@/modules/account/components/orders-table"
import DownloadInvoiceButton from "@/modules/order/components/download-invoice-button"
import { useMatch } from "@tanstack/react-router"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { RotateCcwIcon } from "lucide-react"
import type { FC } from "react"

// The account layout renders these before the page's loader data may be ready (SSR, pending
// navigation), so read it without throwing and render nothing until it arrives.
const useOrderDetail = () =>
  useMatch({
    from: "/$countryCode/_main/account/_dashboard/orders/details/$id",
    shouldThrow: false,
  })?.loaderData

// Typed as FC: the route names these in its staticData, so inferring them from its loader
// data would be circular.

/** "Order #3". */
export const OrderTitle: FC = () => {
  const detail = useOrderDetail()
  return detail ? <>Order #{detail.order.display_id}</> : null
}

export const OrderBadge: FC = () => {
  const detail = useOrderDetail()
  return detail ? <OrderStatusBadge order={detail.order} /> : null
}

/** "Placed Nov 26, 2026 at 1:05 pm by Sam Carter · PO-2026-0418". */
export const OrderSubtitle: FC = () => {
  const detail = useOrderDetail()
  if (!detail) return null
  const { order, customer } = detail
  const poNumber = order.metadata?.po_number
  return (
    <>
      Placed {formatDateAndTime(order.created_at ?? new Date())} by{" "}
      {placedByName(customer)}
      {typeof poNumber === "string" && poNumber && ` · ${poNumber}`}
    </>
  )
}

/** Adds the order's items to the cart again, for buyers who can check out. */
export const ReorderAllButton: FC = () => {
  const detail = useOrderDetail()
  const { canOrder } = useCatalogAccess()
  const { reorder, pending } = useReorder(detail?.regionId)
  if (!detail) return null

  const { order, customer } = detail
  // Company employees need `shop` to check out; customers without a company can always buy.
  const canShop =
    canOrder &&
    (!customer.employee || customer.employee.permissions.includes("shop"))
  if (!canShop) return null

  return (
    <button
      type="button"
      onClick={() => reorder(toOrderRow(order, customer))}
      disabled={pending === order.id}
      className="flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-ui font-semibold text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50"
      data-testid="reorder-all-button"
    >
      <RotateCcwIcon aria-hidden size={14} />
      Reorder all
    </button>
  )
}

/** The header's actions: the invoice download when the order has one, then "Reorder all". */
export const OrderActions: FC = () => {
  const detail = useOrderDetail()
  if (!detail) return null

  return (
    <div className="flex items-center gap-2">
      {detail.invoice && <DownloadInvoiceButton orderId={detail.order.id} />}
      <ReorderAllButton />
    </div>
  )
}
