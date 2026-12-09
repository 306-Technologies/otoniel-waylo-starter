import { Heading } from "@waylo-commerce/ui/components/heading"
import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import { listApprovalRequests } from "@/lib/data/approvals"
import { retrieveCustomer } from "@/lib/data/customer"
import { listCompanyOrders, listOrders } from "@/lib/data/orders"
import { getRegion } from "@/lib/data/regions"
import { toOrderRow } from "@/lib/util/order-row"
import AccountSpinner from "@/modules/account/components/account-spinner"
import AllOrders from "@/modules/account/components/orders-page/all-orders"
import {
  ExportOrdersButton,
  OrdersSubtitle,
} from "@/modules/account/components/orders-page/header"
import PendingCustomerApprovals from "@/modules/account/components/pending-customer-approvals"
import { createFileRoute, notFound } from "@tanstack/react-router"

// The filters run over what's loaded: the company route's page limit.
const ORDERS_TO_LOAD = 100

export const Route = createFileRoute(
  "/$countryCode/_main/account/_dashboard/orders/"
)({
  staticData: {
    accountHeader: {
      title: "Orders",
      Subtitle: OrdersSubtitle,
      Actions: ExportOrdersButton,
      ownCards: true,
    },
  },
  loader: async ({ params }) => {
    const customer = await retrieveCustomer()

    if (!customer) {
      throw notFound()
    }

    // With view_company_orders the page lists the whole company's orders,
    // otherwise the buyer's own.
    const companyWide =
      customer.employee?.permissions.includes("view_company_orders") ?? false
    const [list, { approval_requests }, region] = await Promise.all([
      companyWide
        ? listCompanyOrders(ORDERS_TO_LOAD)
        : listOrders(ORDERS_TO_LOAD).then((orders) => {
            const rows = orders.map((order) => toOrderRow(order, customer))
            return { orders: rows, count: rows.length }
          }),
      listApprovalRequests({ status: "pending" }),
      getRegion(params.countryCode).catch(() => null),
    ])

    // Approvers get the whole company's requests here; this page shows the
    // buyer's own.
    const ownPending = approval_requests.filter(
      (request) => request.requested_by.employee_id === customer.employee?.id
    )

    return {
      customer,
      companyWide,
      orders: list.orders,
      count: list.count,
      ownPending,
      regionId: region?.id,
    }
  },
  head: () => ({
    meta: [
      { title: "Orders" },
      { name: "description", content: "Overview of your previous orders." },
    ],
  }),
  pendingComponent: AccountSpinner,
  component: Orders,
})

function Orders() {
  const { customer, companyWide, orders, count, ownPending, regionId } =
    Route.useLoaderData()
  // Company employees need `shop` to check out; customers without a company can always buy.
  const { canOrder } = useCatalogAccess()
  const canShop =
    canOrder &&
    (!customer.employee || customer.employee.permissions.includes("shop"))

  return (
    <div className="flex flex-col gap-4" data-testid="orders-page-wrapper">
      {ownPending.length > 0 && (
        <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 text-card-foreground">
          <Heading level="h2" className="text-lg font-semibold">
            Waiting for approval
          </Heading>
          <PendingCustomerApprovals requests={ownPending} />
        </section>
      )}
      <AllOrders
        orders={orders}
        count={count}
        customerId={customer.id}
        regionId={regionId}
        canShop={canShop}
        companyWide={companyWide}
      />
    </div>
  )
}
