import { retrieveCustomer } from "@/lib/data/customer"
import { retrieveOrder, retrieveOrderInvoice } from "@/lib/data/orders"
import { getRegion } from "@/lib/data/regions"
import AccountSpinner from "@/modules/account/components/account-spinner"
import AddressCard from "@/modules/account/components/order-detail/address-card"
import {
  OrderActions,
  OrderBadge,
  OrderSubtitle,
  OrderTitle,
} from "@/modules/account/components/order-detail/header"
import OrderItems from "@/modules/account/components/order-detail/order-items"
import OrderProgress from "@/modules/account/components/order-detail/order-progress"
import OrderSummary from "@/modules/account/components/order-detail/order-summary"
import { createFileRoute, notFound } from "@tanstack/react-router"
import { FileTextIcon, TruckIcon } from "lucide-react"

export const Route = createFileRoute(
  "/$countryCode/_main/account/_dashboard/orders/details/$id"
)({
  staticData: {
    accountHeader: {
      title: "Order",
      Title: OrderTitle,
      Badge: OrderBadge,
      Subtitle: OrderSubtitle,
      Actions: OrderActions,
      back: { href: "/account/orders", label: "Back to orders" },
      ownCards: true,
    },
  },
  loader: async ({ params }) => {
    const [order, customer, region, invoice] = await Promise.all([
      retrieveOrder(params.id).catch(() => null),
      retrieveCustomer(),
      getRegion(params.countryCode).catch(() => null),
      retrieveOrderInvoice(params.id).catch(() => null),
    ])

    if (!order || !customer) {
      throw notFound()
    }

    return { order, customer, regionId: region?.id, invoice }
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: `Order #${loaderData.order.display_id}` },
            { name: "description", content: "View your order" },
          ],
        }
      : {},
  pendingComponent: AccountSpinner,
  component: OrderDetailPage,
})

/** Figma "Account page · Workshop · Order detail". */
function OrderDetailPage() {
  const { order } = Route.useLoaderData()

  return (
    <div
      className="grid items-start gap-4 xlarge:grid-cols-cart"
      data-testid="order-details-container"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <OrderProgress order={order} />
        <OrderItems order={order} />
      </div>
      <div className="flex flex-col gap-4">
        <OrderSummary order={order} />
        {order.shipping_address && (
          <AddressCard
            title="Delivery address"
            Icon={TruckIcon}
            address={order.shipping_address}
            testId="shipping-address"
          />
        )}
        {order.billing_address && (
          <AddressCard
            title="Billing address"
            Icon={FileTextIcon}
            address={order.billing_address}
            testId="billing-address"
          />
        )}
      </div>
    </div>
  )
}
