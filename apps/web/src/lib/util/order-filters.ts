import { placedByName } from "@/lib/util/order-row"
import type { CompanyOrder } from "@/types"

export const ORDER_STATUSES = [
  "processing",
  "shipped",
  "delivered",
  "canceled",
] as const
export type OrderStatusKey = (typeof ORDER_STATUSES)[number]

export const ORDER_STATUS_LABELS: Record<OrderStatusKey, string> = {
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  canceled: "Canceled",
}

export const ORDER_PERIODS = {
  "30d": { label: "Last 30 days", days: 30 },
  "90d": { label: "Last 90 days", days: 90 },
  "12m": { label: "Last 12 months", days: 365 },
  all: { label: "All time", days: null },
} as const
export type OrderPeriod = keyof typeof ORDER_PERIODS

export const isOrderPeriod = (value: string): value is OrderPeriod =>
  value in ORDER_PERIODS

/** The same buckets as the status badge: canceled, then delivered, shipped, else processing. */
export const orderStatusKey = (
  order: Pick<CompanyOrder, "status" | "fulfillment_status">
): OrderStatusKey => {
  if (order.status === "canceled") return "canceled"
  switch (order.fulfillment_status) {
    case "delivered":
    case "partially_delivered":
      return "delivered"
    case "shipped":
    case "partially_shipped":
      return "shipped"
    default:
      return "processing"
  }
}

export type OrderFilters = {
  /** Order number, PO number or SKU. */
  query: string
  placedBy: string | null
  period: OrderPeriod
}

/** Orders matching the search, buyer and period, before the status chips narrow them. */
export const filterOrders = (
  orders: CompanyOrder[],
  { query, placedBy, period }: OrderFilters,
  now = new Date()
) => {
  const days = ORDER_PERIODS[period].days
  const since = days === null ? null : now.getTime() - days * 86_400_000
  const needle = query.trim().toLowerCase().replace(/^#/, "")

  return orders.filter((order) => {
    if (placedBy && order.placed_by?.id !== placedBy) return false
    if (since !== null && new Date(order.created_at).getTime() < since) {
      return false
    }
    if (!needle) return true
    return (
      String(order.display_id) === needle ||
      (order.po_number?.toLowerCase().includes(needle) ?? false) ||
      order.items.some(
        (item) => item.sku?.toLowerCase().includes(needle) ?? false
      )
    )
  })
}

export const countByStatus = (orders: CompanyOrder[]) => {
  const counts: Record<OrderStatusKey, number> = {
    processing: 0,
    shipped: 0,
    delivered: 0,
    canceled: 0,
  }
  for (const order of orders) counts[orderStatusKey(order)]++
  return counts
}

/** "2 orders this month · €5,192.00 · 191 items", in the latest order's currency. */
export const thisMonthSummary = (
  orders: CompanyOrder[],
  formatMoney: (amount: number, currencyCode: string) => string,
  now = new Date()
) => {
  const currencyCode = orders[0]?.currency_code
  const placed = orders.filter((order) => {
    const date = new Date(order.created_at)
    return (
      order.status !== "canceled" &&
      order.currency_code === currencyCode &&
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    )
  })
  if (!currencyCode || !placed.length) return "No orders this month"

  const total = placed.reduce((sum, order) => sum + order.total, 0)
  const units = placed.reduce((sum, order) => sum + order.item_count, 0)
  return [
    `${placed.length} ${placed.length === 1 ? "order" : "orders"} this month`,
    formatMoney(total, currencyCode),
    `${units} ${units === 1 ? "item" : "items"}`,
  ].join(" · ")
}

const csvCell = (value: string | number) => {
  const text = String(value)
  // Quote anything with a delimiter, and defuse values a spreadsheet would run as a formula.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** The orders as CSV, one row per order. Totals are plain numbers in the order's currency. */
export const ordersToCsv = (orders: CompanyOrder[]) => {
  const header = [
    "Order",
    "PO number",
    "Placed",
    "Placed by",
    "Items",
    "Total",
    "Currency",
    "Status",
  ]
  const rows = orders.map((order) => [
    order.display_id,
    order.po_number ?? "",
    order.created_at,
    placedByName(order.placed_by),
    order.item_count,
    order.total,
    order.currency_code.toUpperCase(),
    ORDER_STATUS_LABELS[orderStatusKey(order)],
  ])
  return [header, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n")
}
