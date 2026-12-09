import "@/modules/account/account-page-header"
import AccountHeader from "@/modules/account/components/account-header"
import type { StoreCompanyCredit } from "@/types"
import type { B2BCustomer } from "@/types/global"
import { useLocation, useMatches, useParams } from "@tanstack/react-router"
import type { ReactNode } from "react"

/**
 * The signed-in account pages: the header with its tabs, then the page. The overview and pages
 * that say so lay out their own cards; the other pages sit in one card.
 */
const AccountLayout = ({
  customer,
  credit,
  numOpenQuotes,
  numPendingApprovals,
  children,
}: {
  customer: B2BCustomer
  credit: StoreCompanyCredit | null
  numOpenQuotes: number
  numPendingApprovals: number
  children: ReactNode
}) => {
  const pathname = useLocation({ select: (location) => location.pathname })
  const { countryCode = "" } = useParams({ strict: false })
  const isOverview = pathname.replace(/\/$/, "") === `/${countryCode}/account`
  // The deepest route that sets one wins.
  const page = useMatches({
    select: (matches) =>
      matches.findLast((match) => match.staticData.accountHeader)?.staticData
        .accountHeader,
  })

  return (
    <div
      className="content-container flex flex-col gap-4 pb-4"
      data-testid="account-page"
    >
      <AccountHeader
        customer={customer}
        credit={credit}
        numOpenQuotes={numOpenQuotes}
        numPendingApprovals={numPendingApprovals}
        page={page}
      />
      {isOverview || page?.ownCards ? (
        children
      ) : (
        <div className="rounded-3xl bg-card p-6 text-card-foreground small:p-8">
          {children}
        </div>
      )}
    </div>
  )
}

export default AccountLayout
