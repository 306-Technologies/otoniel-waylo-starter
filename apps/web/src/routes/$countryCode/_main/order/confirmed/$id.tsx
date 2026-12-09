import { retrieveOrder } from "@/lib/data/orders"
import OrderCompletedTemplate from "@/modules/order/templates/order-completed-template"
import SkeletonOrderConfirmed from "@/modules/skeletons/templates/skeleton-order-confirmed"
import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/_main/order/confirmed/$id")(
  {
    loader: async ({ params }) => {
      const order = await retrieveOrder(params.id).catch(() => null)

      if (!order) {
        throw notFound()
      }

      return { order }
    },
    head: () => ({
      meta: [
        { title: "Order Confirmed" },
        { name: "description", content: "You purchase was successful" },
      ],
    }),
    pendingComponent: SkeletonOrderConfirmed,
    component: OrderConfirmedPage,
  }
)

function OrderConfirmedPage() {
  const { order } = Route.useLoaderData()

  return <OrderCompletedTemplate order={order} />
}
