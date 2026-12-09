import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@waylo-commerce/ui/components/select"
import {
  countByStatus,
  filterOrders,
  isOrderPeriod,
  ORDER_PERIODS,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  orderStatusKey,
  type OrderPeriod,
  type OrderStatusKey,
} from "@/lib/util/order-filters"
import { placedByName } from "@/lib/util/order-row"
import {
  FilterChip,
  SearchField,
} from "@/modules/account/components/list-toolbar"
import OrdersTable from "@/modules/account/components/orders-table"
import type { CompanyOrder } from "@/types"
import { useMemo, useState } from "react"

const ANYONE = "anyone"
const SELECT =
  "h-auto w-auto gap-1.5 rounded-xl border border-input bg-card px-3.5 py-2 font-semibold shadow-none"

/**
 * The Orders page card (Figma "Account page · Workshop · Orders"): search, status chips, who
 * placed it and when, then the table. Filters run over the loaded orders.
 */
const AllOrders = ({
  orders,
  count,
  customerId,
  regionId,
  canShop,
  companyWide,
}: {
  orders: CompanyOrder[]
  /** Every order the buyer can see, which may be more than were loaded. */
  count: number
  customerId: string
  regionId: string | undefined
  canShop: boolean
  /** The company's orders, not just the buyer's: shows who placed each. */
  companyWide: boolean
}) => {
  const [query, setQuery] = useState("")
  const [placedBy, setPlacedBy] = useState<string | null>(null)
  const [period, setPeriod] = useState<OrderPeriod>("90d")
  const [status, setStatus] = useState<OrderStatusKey | null>(null)

  const matching = useMemo(
    () => filterOrders(orders, { query, placedBy, period }),
    [orders, query, placedBy, period]
  )
  const counts = countByStatus(matching)
  const shown = status
    ? matching.filter((order) => orderStatusKey(order) === status)
    : matching
  const buyers = useMemo(
    () =>
      [
        ...new Map(
          orders.flatMap((order) =>
            order.placed_by ? [[order.placed_by.id, order.placed_by]] : []
          )
        ).values(),
      ].sort((a, b) => placedByName(a).localeCompare(placedByName(b))),
    [orders]
  )

  return (
    <section
      className="flex flex-col gap-3 rounded-3xl bg-card px-5 pb-2 pt-5 text-card-foreground"
      data-testid="orders-wrapper"
    >
      <h2 className="flex items-baseline gap-2 text-lg font-semibold">
        All orders
        <span className="font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
          {count} {count === 1 ? "order" : "orders"}
        </span>
      </h2>

      <div className="flex flex-wrap items-center gap-2">
        <SearchField
          label="Search orders"
          placeholder="Search by order, PO number or SKU"
          value={query}
          onChange={setQuery}
        />
        <FilterChip
          label="All"
          count={matching.length}
          active={status === null}
          onClick={() => setStatus(null)}
        />
        {ORDER_STATUSES.filter(
          (key) => key !== "canceled" || counts.canceled > 0
        ).map((key) => (
          <FilterChip
            key={key}
            label={ORDER_STATUS_LABELS[key]}
            count={counts[key]}
            active={status === key}
            onClick={() => setStatus(key)}
          />
        ))}
        <span className="flex-1" />
        {companyWide && (
          <Select
            value={placedBy ?? ANYONE}
            onValueChange={(value) =>
              setPlacedBy(value === ANYONE ? null : value)
            }
          >
            <SelectTrigger className={SELECT} aria-label="Placed by">
              <span>
                Placed by: <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANYONE}>Anyone</SelectItem>
              {buyers.map((buyer) => (
                <SelectItem key={buyer.id} value={buyer.id}>
                  {placedByName(buyer)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select
          value={period}
          onValueChange={(value) => {
            if (isOrderPeriod(value)) setPeriod(value)
          }}
        >
          <SelectTrigger className={SELECT} aria-label="Placed in">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(ORDER_PERIODS).map(([value, { label }]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {shown.length ? (
        <OrdersTable
          orders={shown}
          regionId={regionId}
          canShop={canShop}
          customerId={customerId}
          showPurchaseDetails
        />
      ) : (
        <p
          className="py-6 text-center text-sm text-muted-foreground"
          data-testid="no-orders-container"
        >
          {orders.length
            ? "No orders match these filters."
            : "No orders yet."}
        </p>
      )}

      <p className="border-t border-border py-2.5 text-ui text-muted-foreground">
        Showing {shown.length} of {count} {count === 1 ? "order" : "orders"}
        {count > orders.length && ` (filters cover the latest ${orders.length})`}
      </p>
    </section>
  )
}

export default AllOrders
