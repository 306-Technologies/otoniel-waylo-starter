import { STORE_NAME } from "@/lib/brand"
import AiSlot from "@/modules/ai-slots/ai-slot"
import { retrieveCustomer } from "@/lib/data/customer"
import { listOrders } from "@/lib/data/orders"
import { getRegion, listRegions } from "@/lib/data/regions"
import { getSignInPanel } from "@/lib/data/sign-in-panel"
import AccountSpinner from "@/modules/account/components/account-spinner"
import Overview from "@/modules/account/components/overview"
import LoginTemplate from "@/modules/account/templates/login-template"
import { createFileRoute } from "@tanstack/react-router"

// Enough recent orders for "this month" and buy again on the overview.
const ORDERS_TO_READ = 50

export const Route = createFileRoute("/$countryCode/_main/account/")({
  loader: async ({ params }) => {
    const customer = await retrieveCustomer().catch(() => null)

    if (!customer) {
      const [regions, panel] = await Promise.all([
        listRegions(),
        getSignInPanel(),
      ])
      return { customer, regions, panel, overview: null }
    }

    // Credit and open quotes come from the account layout's loader.
    const [orders, region] = await Promise.all([
      listOrders(ORDERS_TO_READ).catch(() => null),
      getRegion(params.countryCode).catch(() => null),
    ])

    return {
      customer,
      regions: null,
      panel: null,
      overview: { orders, region: region ?? null },
    }
  },
  head: ({ loaderData }) => ({
    meta: loaderData?.customer
      ? [
          { title: "Account" },
          {
            name: "description",
            content: "Overview of your account activity.",
          },
        ]
      : [
          { title: "Log in" },
          {
            name: "description",
            content: `Log in to your ${STORE_NAME} account.`,
          },
        ],
  }),
  pendingComponent: AccountSpinner,
  component: AccountIndex,
})

function AccountIndex() {
  const { customer, regions, panel, overview } = Route.useLoaderData()

  if (!customer || !overview) {
    return <LoginTemplate regions={regions ?? []} panel={panel} />
  }

  return (
    <>
      <Overview customer={customer} {...overview} />
      <AiSlot slot={{ placement: "account" }} />
    </>
  )
}
