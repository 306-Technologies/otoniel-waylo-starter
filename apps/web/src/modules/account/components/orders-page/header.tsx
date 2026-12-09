import { convertToLocale } from "@/lib/util/money"
import { ordersToCsv, thisMonthSummary } from "@/lib/util/order-filters"
import { useMatch } from "@tanstack/react-router"
import { DownloadIcon } from "lucide-react"
import type { FC } from "react"

// The account layout renders these before the page's loader data may be ready (SSR, pending
// navigation), so read it without throwing and render nothing until it arrives.
const useOrders = () =>
  useMatch({
    from: "/$countryCode/_main/account/_dashboard/orders/",
    shouldThrow: false,
  })?.loaderData?.orders

/** "2 orders this month · €5,192.00 · 191 items" under the Orders title. */
// Typed as FC: the route names these in its staticData, so inferring them from its loader
// data would be circular.
export const OrdersSubtitle: FC = () => {
  const orders = useOrders()
  if (!orders) return null
  return (
    <>
      {thisMonthSummary(orders, (amount, currency_code) =>
        convertToLocale({ amount, currency_code })
      )}
    </>
  )
}

/** Downloads the loaded orders as a CSV file. */
export const ExportOrdersButton: FC = () => {
  const orders = useOrders()
  if (!orders) return null

  const download = () => {
    const blob = new Blob([ordersToCsv(orders)], {
      type: "text/csv;charset=utf-8",
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={!orders.length}
      className="flex items-center gap-1.5 rounded-xl border border-input bg-card px-3.5 py-2 text-ui font-semibold outline-none transition-colors hover:bg-muted focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50"
    >
      <DownloadIcon aria-hidden size={14} />
      Export CSV
    </button>
  )
}
