import { SectionRow } from "@medusajs/dashboard/components"
import { Container, Heading } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { REASON_LABEL } from "../labels"
import type { ApprovalRequest } from "../types"
import { ApprovalStatusBadge } from "./approval-status-badge"

export const ApprovalGeneralSection = ({
  request,
}: {
  request: ApprovalRequest
}) => (
  <Container className="divide-y p-0">
    <div className="flex items-center gap-x-3 px-6 py-4">
      <Heading>Approval request</Heading>
      <ApprovalStatusBadge status={request.status} />
    </div>
    <SectionRow
      title="Reason"
      value={request.reasons.map((reason) => REASON_LABEL[reason]).join(", ")}
    />
    <SectionRow
      title="Approvals"
      value={`${request.approvals_count} of ${request.required_approvals}`}
    />
    <SectionRow
      title="Requested"
      value={formatDateAndTime(request.created_at)}
    />
    <SectionRow title="Expires" value={formatDateAndTime(request.expires_at)} />
  </Container>
)
