import { retrieveCustomer } from "@/lib/data/customer"
import { listApprovalRequests } from "@/lib/data/approvals"
import { FEATURES } from "@/lib/features"
import { searchString } from "@/lib/util/search-params"
import ApprovalRequestsList, {
  APPROVALS_PAGE_SIZE,
} from "@/modules/account/components/approval-requests-list"
import AccountSpinner from "@/modules/account/components/account-spinner"
import {
  AccountCard,
  AccountColumns,
  IconTile,
} from "@/modules/account/components/account-card"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { CheckIcon, TruckIcon, UserIcon } from "lucide-react"
import type { FC } from "react"
import type { ApprovalRequestStatus } from "@/types/approval"
import { createFileRoute, notFound, useMatch } from "@tanstack/react-router"

type SectionStatus = Extract<
  ApprovalRequestStatus,
  "pending" | "approved" | "rejected"
>

const SECTIONS: { status: SectionStatus; title: string }[] = [
  { status: "pending", title: "Pending" },
  { status: "approved", title: "Approved" },
  { status: "rejected", title: "Rejected" },
]

// The account layout renders the header before this page's loader data may be ready.
const ApprovalsSubtitle: FC = () => {
  const data = useMatch({
    from: "/$countryCode/_main/account/_dashboard/approvals",
    shouldThrow: false,
  })?.loaderData
  if (!data) return null
  const pending = data.sections.find((s) => s.status === "pending")
  return (
    <>
      {pending?.requests.count ?? 0} pending · orders over a buyer&apos;s limit
      come here
    </>
  )
}

const STEPS = [
  {
    Icon: UserIcon,
    title: "A buyer goes over their limit",
    detail: "Checkout sends the cart to an approver",
  },
  {
    Icon: CheckIcon,
    title: "You approve or reject",
    detail: "The buyer can see the decision",
  },
  {
    Icon: TruckIcon,
    title: "Approved orders ship as normal",
    detail: "The buyer places the order once approved",
  },
]

const toPage = (value: string | undefined) => Number(value) || 1

export const Route = createFileRoute(
  "/$countryCode/_main/account/_dashboard/approvals"
)({
  staticData: {
    accountHeader: {
      title: "Approvals",
      Subtitle: ApprovalsSubtitle,
      ownCards: true,
    },
  },
  validateSearch: (search: Record<string, unknown>) => ({
    pendingPage: searchString(search.pendingPage),
    approvedPage: searchString(search.approvedPage),
    rejectedPage: searchString(search.rejectedPage),
  }),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const customer = await retrieveCustomer()

    if (!customer) {
      throw notFound()
    }

    if (!FEATURES.approvals) {
      throw notFound()
    }

    const pages: Record<SectionStatus, number> = {
      pending: toPage(deps.pendingPage),
      approved: toPage(deps.approvedPage),
      rejected: toPage(deps.rejectedPage),
    }

    const sections = await Promise.all(
      SECTIONS.map(async ({ status, title }) => ({
        status,
        title,
        currentPage: pages[status],
        requests: await listApprovalRequests({
          status,
          offset: (pages[status] - 1) * APPROVALS_PAGE_SIZE,
          limit: APPROVALS_PAGE_SIZE,
        }),
      }))
    )

    return {
      sections,
      canDecide: customer.employee?.permissions.includes("approve") ?? false,
    }
  },
  head: () => ({
    meta: [
      { title: "Approvals" },
      {
        name: "description",
        content: "Orders waiting for your company's approval.",
      },
    ],
  }),
  pendingComponent: AccountSpinner,
  component: Approvals,
})

/** Figma "Account page · Workshop · Approvals". */
function Approvals() {
  const { sections, canDecide } = Route.useLoaderData()

  return (
    <AccountColumns
      main={
        <>
          <nav aria-label="Approval sections" className="flex flex-wrap gap-2">
            {sections.map(({ status, title, requests }) => (
              <a
                key={status}
                href={`#${status}`}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3.5 py-1.5 text-ui font-semibold outline-none transition-colors focus-visible:shadow-focus",
                  status === "pending"
                    ? "bg-foreground text-background"
                    : "bg-card hover:bg-muted"
                )}
              >
                {title}
                <span className="font-mono text-2xs opacity-70">
                  {requests.count}
                </span>
              </a>
            ))}
          </nav>
          {sections.map(({ status, title, currentPage, requests }) => (
            <AccountCard
              key={status}
              id={status}
              title={title}
              aside={`${requests.count} ${
                requests.count === 1 ? "request" : "requests"
              }`}
              testId={`approvals-${status}`}
            >
              <ApprovalRequestsList
                pageParam={`${status}Page`}
                currentPage={currentPage}
                requests={requests}
                canDecide={canDecide}
                emptyText={`No ${title.toLowerCase()} requests.`}
                layout={status === "pending" ? "cards" : "table"}
              />
            </AccountCard>
          ))}
        </>
      }
      side={
        <AccountCard title="How approvals work">
          <ol className="flex flex-col gap-4">
            {STEPS.map(({ Icon, title, detail }) => (
              <li key={title} className="flex items-center gap-3">
                <IconTile>
                  <Icon size={15} />
                </IconTile>
                <span className="flex flex-col">
                  <span className="text-sm font-medium">{title}</span>
                  <span className="text-xs text-muted-foreground">
                    {detail}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </AccountCard>
      }
    />
  )
}
