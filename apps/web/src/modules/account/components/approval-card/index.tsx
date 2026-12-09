import {
  StatusBadge,
  type StatusBadgeColor,
} from "@waylo-commerce/ui/components/badge"
import { convertToLocale } from "@/lib/util/money"
import { Person } from "@/modules/account/components/account-card"
import ApprovalCardActions from "@/modules/account/components/approval-card-actions"
import type {
  ApprovalPerson,
  ApprovalReason,
  ApprovalRequest,
  ApprovalRequestStatus,
} from "@/types/approval"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { TriangleAlertIcon } from "lucide-react"

export const APPROVAL_STATUS: Record<
  ApprovalRequestStatus,
  { label: string; color: StatusBadgeColor }
> = {
  pending: { label: "Pending", color: "orange" },
  approved: { label: "Approved", color: "green" },
  rejected: { label: "Rejected", color: "red" },
  invalidated: { label: "Cart changed", color: "grey" },
  expired: { label: "Expired", color: "grey" },
}

const REASON: Record<ApprovalReason, string> = {
  threshold: "This order is over the company's approval threshold",
  spending_limit: "This order is over the buyer's spending limit",
}

export const personName = (person: ApprovalPerson) =>
  [person.first_name, person.last_name].filter(Boolean).join(" ") ||
  person.email ||
  "Former employee"

/** "Hi-vis vest, Safety boots and 1 more". */
const itemSummary = (titles: string[]) =>
  titles.length <= 2
    ? titles.join(" and ")
    : `${titles.slice(0, 2).join(", ")} and ${titles.length - 2} more`

/** One approval request as a bordered box (Figma "Approval/Request"). */
export default function ApprovalCard({
  request,
  canDecide,
}: {
  request: ApprovalRequest
  canDecide: boolean
}) {
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: request.currency_code })
  const units = request.items.reduce((sum, item) => sum + item.quantity, 0)
  const status = APPROVAL_STATUS[request.status]

  return (
    <article
      className="flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-4"
      data-testid="approval-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Person
          name={personName(request.requested_by)}
          detail={`Requested ${formatDateAndTime(request.created_at)}`}
        />
        <div className="flex flex-col items-end">
          <span className="text-lg font-semibold">
            {money(request.cart_total)}
          </span>
          <span className="text-xs text-muted-foreground">
            {request.items.length}{" "}
            {request.items.length === 1 ? "line" : "lines"} · {units}{" "}
            {units === 1 ? "item" : "items"}
          </span>
        </div>
      </div>

      {request.status === "pending" &&
        request.reasons.map((reason) => (
          <p
            key={reason}
            className="flex items-center gap-2 rounded-xl bg-accent px-3 py-2 text-ui font-medium text-accent-foreground"
          >
            <TriangleAlertIcon aria-hidden size={14} />
            {REASON[reason]}
          </p>
        ))}

      {request.items.length > 0 && (
        <p className="text-ui text-muted-foreground">
          {itemSummary(request.items.map((item) => item.title))}
        </p>
      )}

      {request.decisions.length > 0 && (
        <ul className="flex flex-col gap-1">
          {request.decisions.map((decision) => (
            <li key={decision.id} className="text-xs text-muted-foreground">
              {decision.decision === "approved" ? "Approved" : "Rejected"} by{" "}
              {personName(decision.approver)},{" "}
              {formatDateAndTime(decision.created_at)}
              {decision.note ? `: ${decision.note}` : ""}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          {request.status !== "pending" && (
            <StatusBadge color={status.color}>{status.label}</StatusBadge>
          )}
          {request.approvals_count} of {request.required_approvals} approvals
          {request.status === "pending" &&
            ` · expires ${formatDateAndTime(request.expires_at)}`}
        </span>
        {canDecide && request.status === "pending" && (
          <ApprovalCardActions request={request} />
        )}
      </div>
    </article>
  )
}
