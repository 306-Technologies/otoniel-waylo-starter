import { listApprovalRequests } from "@/lib/data/approvals"
import { retrieveCompanyCredit } from "@/lib/data/companies"
import { retrieveCustomer } from "@/lib/data/customer"
import { fetchQuotes } from "@/lib/data/quotes"
import { FEATURES } from "@/lib/features"
import AccountLayout from "@/modules/account/templates/account-layout"
import type { StoreQuote } from "@/types"
import { Outlet, createFileRoute } from "@tanstack/react-router"

// Quotes waiting on the seller or on the buyer. The overview lists the latest few.
const OPEN_QUOTE_STATUSES = ["pending_merchant", "pending_customer"] as const
const OPEN_QUOTES_TO_SHOW = 3
const NO_QUOTES: { quotes: StoreQuote[]; count: number } = {
  quotes: [],
  count: 0,
}

export const Route = createFileRoute("/$countryCode/_main/account")({
  beforeLoad: async () => {
    const customer = await retrieveCustomer().catch(() => null)
    return { signedIn: !!customer }
  },
  loader: async () => {
    const customer = await retrieveCustomer().catch(() => null)
    if (!customer) {
      return {
        customer,
        credit: null,
        openQuotes: NO_QUOTES,
        numPendingApprovals: 0,
      }
    }

    const canApprove =
      customer.employee?.permissions.includes("approve") ?? false
    const [credit, openQuotes, numPendingApprovals] = await Promise.all([
      customer.employee
        ? retrieveCompanyCredit().catch(() => null)
        : Promise.resolve(null),
      FEATURES.quotes
        ? fetchQuotes({
            status: [...OPEN_QUOTE_STATUSES],
            limit: OPEN_QUOTES_TO_SHOW,
          })
            .then(({ quotes, count }) => ({ quotes, count }))
            .catch(() => NO_QUOTES)
        : Promise.resolve(NO_QUOTES),
      canApprove
        ? listApprovalRequests({ status: "pending", limit: 1 })
            .then(({ count }) => count)
            .catch(() => 0)
        : Promise.resolve(0),
    ])

    return { customer, credit, openQuotes, numPendingApprovals }
  },
  component: AccountPageLayout,
})

function AccountPageLayout() {
  const { customer, credit, openQuotes, numPendingApprovals } =
    Route.useLoaderData()

  if (!customer) {
    return <Outlet />
  }

  return (
    <AccountLayout
      customer={customer}
      credit={credit}
      numOpenQuotes={openQuotes.count}
      numPendingApprovals={numPendingApprovals}
    >
      <Outlet />
    </AccountLayout>
  )
}
