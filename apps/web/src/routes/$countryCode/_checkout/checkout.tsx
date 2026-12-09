import { retrieveCart } from "@/lib/data/cart"
import { retrieveCompanyCredit } from "@/lib/data/companies"
import { retrieveCustomer } from "@/lib/data/customer"
import { listCartShippingMethods } from "@/lib/data/fulfillment"
import { listCartPaymentMethods } from "@/lib/data/payment"
import { searchString } from "@/lib/util/search-params"
import Wrapper from "@/modules/checkout/components/payment-wrapper"
import CheckoutForm from "@/modules/checkout/templates/checkout-form"
import CheckoutSummary from "@/modules/checkout/templates/checkout-summary"
import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/_checkout/checkout")({
  // `step` is from the old step-by-step checkout; links that still send it land here.
  validateSearch: (search: Record<string, unknown>) => ({
    cartId: searchString(search.cartId),
    step: searchString(search.step),
  }),
  loaderDeps: ({ search }) => ({ cartId: search.cartId }),
  loader: async ({ deps }) => {
    const cart = await retrieveCart(deps.cartId)

    if (!cart) {
      throw notFound()
    }

    const [customer, shippingMethods, paymentMethods] = await Promise.all([
      retrieveCustomer(),
      listCartShippingMethods(cart.id),
      listCartPaymentMethods(cart.region?.id ?? ""),
    ])

    // Net terms decide what "Pay by invoice" says. Null without a company.
    const credit = customer?.employee
      ? await retrieveCompanyCredit().catch(() => null)
      : null

    return {
      cart,
      customer,
      credit,
      shippingMethods: shippingMethods ?? [],
      paymentMethods: paymentMethods ?? [],
    }
  },
  head: () => ({ meta: [{ title: "Checkout" }] }),
  component: Checkout,
})

/** Figma "Checkout page · Workshop". */
function Checkout() {
  const { cart, customer, credit, shippingMethods, paymentMethods } =
    Route.useLoaderData()

  return (
    <Wrapper cart={cart}>
      <div className="grid items-start gap-4 small:grid-cols-cart">
        <CheckoutForm
          cart={cart}
          customer={customer}
          credit={credit}
          shippingMethods={shippingMethods}
          paymentMethods={paymentMethods}
        />
        <CheckoutSummary cart={cart} />
      </div>
    </Wrapper>
  )
}
