import { StatusBadge } from "@medusajs/ui"
import { APPROVAL_STATUS } from "../labels"
import type { ApprovalRequestStatus } from "../types"

export const ApprovalStatusBadge = ({
  status,
}: {
  status: ApprovalRequestStatus
}) => (
  <StatusBadge color={APPROVAL_STATUS[status].color}>
    {APPROVAL_STATUS[status].label}
  </StatusBadge>
)
