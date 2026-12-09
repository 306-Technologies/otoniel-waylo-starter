import { toOrderRow } from "@/lib/util/order-row"
import OrdersTable from "@/modules/account/components/orders-table"
import type { B2BCustomer } from "@/types/global"
import type { HttpTypes } from "@medusajs/types"

import { OverviewCard } from "./card"

const ORDERS_TO_SHOW = 5

/** The buyer's latest orders, linking to the Orders page for the rest. */
const RecentOrders = ({
  orders,
  customer,
  regionId,
  canShop,
}: {
  orders: HttpTypes.StoreOrder[]
  customer: B2BCustomer
  regionId: string | undefined
  /** Without the `shop` permission checkout is refused, so there's no Reorder. */
  canShop: boolean
}) => {
  const shown = orders
    .slice(0, ORDERS_TO_SHOW)
    .map((order) => toOrderRow(order, customer))

  return (
    <OverviewCard
      title="Recent orders"
      link={{ href: "/account/orders", label: "All orders" }}
      testId="orders-wrapper"
    >
      {shown.length ? (
        <OrdersTable
          orders={shown}
          regionId={regionId}
          canShop={canShop}
          customerId={customer.id}
        />
      ) : (
        <p
          className="text-sm text-muted-foreground"
          data-testid="no-orders-message"
        >
          No orders yet.
        </p>
      )}
    </OverviewCard>
  )
}

export default RecentOrders
