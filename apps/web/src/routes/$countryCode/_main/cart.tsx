import { CartProvider } from "@/lib/context/cart-context"
import { retrieveCart } from "@/lib/data/cart"
import { retrieveCompanyCredit } from "@/lib/data/companies"
import { retrieveCustomer } from "@/lib/data/customer"
import CartTemplate from "@/modules/cart/templates"
import SkeletonCartPage from "@/modules/skeletons/templates/skeleton-cart-page"
import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/_main/cart")({
  beforeLoad: ({ params, context }) => {
    if (!context.catalogAccess.canOrder) {
      throw redirect({
        to: "/$countryCode",
        params: { countryCode: params.countryCode },
      })
    }
  },
  loader: async () => {
    const [cart, customer, credit] = await Promise.all([
      retrieveCart().catch(() => null),
      retrieveCustomer(),
      // Only for the "Pay by invoice" line; the cart works without it.
      retrieveCompanyCredit().catch(() => null),
    ])

    return { cart, customer, credit }
  },
  head: () => ({
    meta: [
      { title: "Cart" },
      { name: "description", content: "View your cart" },
    ],
  }),
  pendingComponent: SkeletonCartPage,
  component: Cart,
})

function Cart() {
  const { cart, customer, credit } = Route.useLoaderData()

  return (
    <CartProvider cart={cart}>
      <CartTemplate customer={customer} credit={credit} />
    </CartProvider>
  )
}
