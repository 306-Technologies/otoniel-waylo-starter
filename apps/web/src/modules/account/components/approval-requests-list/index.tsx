import { StatusBadge } from "@waylo-commerce/ui/components/badge"
import { convertToLocale } from "@/lib/util/money"
import { Person } from "@/modules/account/components/account-card"
import ApprovalCard, {
  APPROVAL_STATUS,
  personName,
} from "@/modules/account/components/approval-card"
import ResourcePagination from "@/modules/account/components/resource-pagination"
import type {
  ApprovalRequest,
  StoreApprovalRequestsResponse,
} from "@/types/approval"
import { formatDateAndTime } from "@waylo-commerce/utils"

export const APPROVALS_PAGE_SIZE = 5

const HEAD =
  "font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground"

const decidedBy = (request: ApprovalRequest) => {
  const last = request.decisions.at(-1)
  return last ? personName(last.approver) : "Not decided"
}

/** Decided requests as rows (Figma "Card/Approved"). */
const RequestRow = ({ request }: { request: ApprovalRequest }) => {
  const status = APPROVAL_STATUS[request.status]
  return (
    <li
      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border py-3 text-sm last:border-0"
      data-testid="approval-row"
    >
      <span className="min-w-0 flex-1">
        <Person name={personName(request.requested_by)} />
      </span>
      <span className="w-40 text-muted-foreground">
        {formatDateAndTime(request.created_at)}
      </span>
      <span className="w-28 text-right font-medium">
        {convertToLocale({
          amount: request.cart_total,
          currency_code: request.currency_code,
        })}
      </span>
      <span className="w-36 truncate">{decidedBy(request)}</span>
      <span className="flex w-28 justify-end">
        <StatusBadge color={status.color}>{status.label}</StatusBadge>
      </span>
    </li>
  )
}

export default function ApprovalRequestsList({
  pageParam,
  currentPage,
  requests: { approval_requests, count },
  canDecide,
  emptyText,
  layout = "cards",
}: {
  pageParam: string
  currentPage: number
  requests: StoreApprovalRequestsResponse
  canDecide: boolean
  emptyText: string
  layout?: "cards" | "table"
}) {
  const totalPages = Math.ceil(count / APPROVALS_PAGE_SIZE)

  if (!approval_requests.length) {
    return <p className="text-ui text-muted-foreground">{emptyText}</p>
  }

  return (
    <div className="flex w-full flex-col gap-4">
      {layout === "table" ? (
        <div className="flex flex-col">
          <div className="hidden items-center gap-4 border-b border-border pb-2 small:flex">
            <span className={`flex-1 ${HEAD}`}>Requested by</span>
            <span className={`w-40 ${HEAD}`}>Requested</span>
            <span className={`w-28 text-right ${HEAD}`}>Total</span>
            <span className={`w-36 ${HEAD}`}>Decided by</span>
            <span className={`w-28 text-right ${HEAD}`}>Status</span>
          </div>
          <ul className="flex flex-col">
            {approval_requests.map((request) => (
              <RequestRow key={request.id} request={request} />
            ))}
          </ul>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {approval_requests.map((request) => (
            <ApprovalCard
              key={request.id}
              request={request}
              canDecide={canDecide}
            />
          ))}
        </div>
      )}
      {totalPages > 1 && (
        <ResourcePagination
          totalPages={totalPages}
          currentPage={currentPage}
          pageParam={pageParam}
        />
      )}
    </div>
  )
}
