import { Heading } from "@waylo-commerce/ui/components/heading"
import { Text } from "@waylo-commerce/ui/components/text"
import { retrieveCustomer } from "@/lib/data/customer"
import { listSavedCarts } from "@/lib/data/saved-carts"
import { FEATURES } from "@/lib/features"
import AccountSpinner from "@/modules/account/components/account-spinner"
import SavedCartsList from "@/modules/account/components/saved-carts"
import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/_main/account/_dashboard/saved-carts/")({
  beforeLoad: ({ context }) => {
    if (!FEATURES.savedCarts || !context.catalogAccess.canOrder) {
      throw notFound()
    }
  },
  loader: async () => {
    const [customer, savedCarts] = await Promise.all([retrieveCustomer(), listSavedCarts()])
    if (!customer) {
      throw notFound()
    }
    return { savedCarts, inCompany: customer.employee?.company.status === "active" }
  },
  head: () => ({
    meta: [
      { title: "Saved carts" },
      { name: "description", content: "Carts you saved to check out later, and carts your colleagues shared." },
    ],
  }),
  pendingComponent: AccountSpinner,
  component: SavedCarts,
})

function SavedCarts() {
  const { savedCarts, inCompany } = Route.useLoaderData()

  return (
    <div className="w-full flex flex-col gap-y-4">
      <Heading>Saved carts</Heading>
      <Text className="text-muted-foreground">
        Carts you saved to check out later. Open one to keep adding to it or check it out. Share a cart with your
        company and colleagues can add its items to their own cart.
      </Text>
      <SavedCartsList savedCarts={savedCarts} inCompany={inCompany} />
    </div>
  )
}
