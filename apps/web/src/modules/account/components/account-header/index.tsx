import { cn } from "@waylo-commerce/ui/lib/utils"
import { signout } from "@/lib/data/customer"
import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import { FEATURES } from "@/lib/features"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { clearRecentSearches } from "@/modules/layout/components/search/recent-searches"
import type { AccountPageHeader } from "@/modules/account/account-page-header"
import type { B2BCustomer } from "@/types/global"
import type { CompanyRole, StoreCompanyCredit } from "@/types"
import { useLocation, useParams } from "@tanstack/react-router"
import { ArrowLeftIcon, LogOutIcon } from "lucide-react"

export const ROLE_LABELS: Record<CompanyRole, string> = {
  owner: "Owner",
  admin: "Admin",
  buyer: "Buyer",
  viewer: "Viewer",
}

type Tab = { href: string; label: string; count?: number; testId: string }

/**
 * The account pages' header (Figma "Account page · Workshop"): the page's title, line and buttons
 * (on the overview, a welcome and the buyer's terms, role and company), then a tab per account
 * page and Log out.
 */
const AccountHeader = ({
  customer,
  credit,
  numOpenQuotes,
  numPendingApprovals,
  page,
}: {
  customer: B2BCustomer
  page?: AccountPageHeader
  credit: StoreCompanyCredit | null
  numOpenQuotes: number
  numPendingApprovals: number
}) => {
  const pathname = useLocation({ select: (location) => location.pathname })
  const { countryCode = "" } = useParams({ strict: false })
  const employee = customer.employee
  const { canOrder } = useCatalogAccess()
  const canApprove = employee?.permissions.includes("approve") ?? false

  const tabs: Tab[] = [
    { href: "/account", label: "Overview", testId: "overview-link" },
    { href: "/account/orders", label: "Orders", testId: "orders-link" },
    ...(FEATURES.quotes && canOrder
      ? [
          {
            href: "/account/quotes",
            label: "Quotes",
            count: numOpenQuotes,
            testId: "quotes-link",
          },
        ]
      : []),
    ...(FEATURES.approvals && canApprove
      ? [
          {
            href: "/account/approvals",
            label: "Approvals",
            count: numPendingApprovals,
            testId: "approvals-link",
          },
        ]
      : []),
    ...(FEATURES.quickOrder && canOrder
      ? [{ href: "/account/quick-order", label: "Quick order", testId: "quick-order-link" }]
      : []),
    ...(FEATURES.savedCarts && canOrder
      ? [{ href: "/account/saved-carts", label: "Saved carts", testId: "saved-carts-link" }]
      : []),
    { href: "/account/company", label: "Company", testId: "company-link" },
    {
      href: "/account/addresses",
      label: "Addresses",
      testId: "addresses-link",
    },
    { href: "/account/profile", label: "Profile", testId: "profile-link" },
    { href: "/account/ai-clients", label: "AI clients", testId: "ai-clients-link" },
  ]

  const isCurrent = (href: string) => {
    const path = `/${countryCode}${href}`
    return href === "/account"
      ? pathname === path || pathname === `${path}/`
      : pathname.startsWith(path)
  }

  const details = [
    credit?.status === "active" ? `Net ${credit.terms_days}` : null,
    employee
      ? `${ROLE_LABELS[employee.role]} at ${employee.company.name}`
      : null,
  ].filter(Boolean)

  return (
    <header className="flex flex-col rounded-3xl bg-card text-card-foreground">
      <div className="flex flex-wrap items-end gap-4 px-6 pb-6 pt-8 small:px-8">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          {page?.back && (
            <LocalizedClientLink
              href={page.back.href}
              className="flex w-fit items-center gap-1.5 rounded pb-1 text-ui font-medium outline-none hover:text-muted-foreground focus-visible:shadow-focus"
              data-testid="back-link"
            >
              <ArrowLeftIcon aria-hidden size={14} />
              {page.back.label}
            </LocalizedClientLink>
          )}
          {page ? (
            <div className="flex flex-wrap items-center gap-3.5">
              <h1 className="font-display text-4xl leading-none small:text-6xl">
                {page.Title ? <page.Title /> : page.title}
              </h1>
              {page.Badge && <page.Badge />}
            </div>
          ) : (
            <h1
              className="font-display text-4xl leading-none small:text-6xl"
              data-testid="welcome-message"
              data-value={customer.first_name}
            >
              {customer.first_name
                ? `Welcome back, ${customer.first_name}`
                : "Your account"}
            </h1>
          )}
          {page?.Subtitle ? (
            <p className="text-muted-foreground">
              <page.Subtitle />
            </p>
          ) : (
            !page &&
            details.length > 0 && (
              <p className="text-muted-foreground">{details.join(" · ")}</p>
            )
          )}
        </div>
        {page?.Actions && (
          <div className="flex items-center gap-2">
            <page.Actions />
          </div>
        )}
      </div>

      <nav
        aria-label="Account"
        className="flex items-center gap-4 border-t border-border px-6 small:px-8"
      >
        <ul className="no-scrollbar -mb-px flex min-w-0 flex-1 gap-6 overflow-x-auto">
          {tabs.map((tab) => {
            const current = isCurrent(tab.href)
            return (
              <li key={tab.href} className="shrink-0">
                <LocalizedClientLink
                  href={tab.href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 border-b-2 py-4 text-sm font-medium outline-none transition-colors focus-visible:shadow-focus",
                    current
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                  data-testid={tab.testId}
                >
                  {tab.label}
                  {!!tab.count && (
                    <span className="rounded-md bg-muted px-1.5 font-mono text-2xs leading-5 text-muted-foreground">
                      {tab.count}
                    </span>
                  )}
                </LocalizedClientLink>
              </li>
            )
          })}
        </ul>
        <button
          type="button"
          onClick={() => {
            // Recent searches stay in this browser, so a shared device doesn't show them to
            // the next person.
            clearRecentSearches()
            signout(countryCode)
          }}
          aria-label="Log out"
          className="flex shrink-0 items-center gap-1.5 rounded py-4 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:shadow-focus"
          data-testid="logout-button"
        >
          <LogOutIcon aria-hidden size={15} />
          <span className="hidden xsmall:inline">Log out</span>
        </button>
      </nav>
    </header>
  )
}

export default AccountHeader
