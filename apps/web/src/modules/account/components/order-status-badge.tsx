import {
  StatusBadge,
  type StatusBadgeColor,
} from "@waylo-commerce/ui/components/badge"
import {
  ORDER_STATUS_LABELS,
  orderStatusKey,
  type OrderStatusKey,
} from "@/lib/util/order-filters"

const COLORS: Record<OrderStatusKey, StatusBadgeColor> = {
  processing: "orange",
  shipped: "green",
  delivered: "grey",
  canceled: "red",
}

/** Where the order is, from its own and its fulfillment status. */
export default function OrderStatusBadge({
  order,
}: {
  order: { status: string; fulfillment_status: string }
}) {
  const key = orderStatusKey(order)
  return <StatusBadge color={COLORS[key]}>{ORDER_STATUS_LABELS[key]}</StatusBadge>
}
