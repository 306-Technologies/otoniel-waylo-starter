import { retrieveCustomer } from "@/lib/data/customer"
import { getRegion } from "@/lib/data/regions"
import AccountSpinner from "@/modules/account/components/account-spinner"
import AddAddress from "@/modules/account/components/address-card/add-address"
import AddressBook from "@/modules/account/components/address-book"
import { createFileRoute, notFound, useMatch } from "@tanstack/react-router"
import type { FC } from "react"

// The account layout renders the header before this page's loader data may be ready, so these
// read it without throwing and render nothing until it arrives.
const useAddressesData = () =>
  useMatch({
    from: "/$countryCode/_main/account/_dashboard/addresses",
    shouldThrow: false,
  })?.loaderData

// Typed as FC: the route names these in its staticData.

/** "2 saved · available at checkout" under the Addresses title. */
const AddressesSubtitle: FC = () => {
  const data = useAddressesData()
  if (!data) return null
  const count = data.customer.addresses.length
  return (
    <>{count ? `${count} saved · available at checkout` : "None saved yet"}</>
  )
}

const NewAddressButton: FC = () => {
  const data = useAddressesData()
  if (!data) return null
  return <AddAddress region={data.region} variant="button" />
}

export const Route = createFileRoute(
  "/$countryCode/_main/account/_dashboard/addresses"
)({
  staticData: {
    accountHeader: {
      title: "Addresses",
      Subtitle: AddressesSubtitle,
      Actions: NewAddressButton,
      ownCards: true,
    },
  },
  loader: async ({ params }) => {
    const customer = await retrieveCustomer()

    if (!customer) {
      throw notFound()
    }

    const region = await getRegion(params.countryCode)

    if (!region) {
      throw notFound()
    }

    return { customer, region }
  },
  head: () => ({
    meta: [
      { title: "Addresses" },
      { name: "description", content: "View your addresses" },
    ],
  }),
  pendingComponent: AccountSpinner,
  component: Addresses,
})

/** Figma "Account page · Workshop · Addresses". */
function Addresses() {
  const { customer, region } = Route.useLoaderData()

  return (
    <div data-testid="addresses-page-wrapper">
      <AddressBook customer={customer} region={region} />
    </div>
  )
}
