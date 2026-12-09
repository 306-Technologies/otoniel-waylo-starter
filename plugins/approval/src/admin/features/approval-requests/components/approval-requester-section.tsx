import { PersonSection } from "@waylo-commerce/admin-ui"
import type { ApprovalRequest } from "../types"

export const ApprovalRequesterSection = ({
  request,
}: {
  request: ApprovalRequest
}) => (
  <PersonSection
    title="Requested by"
    person={request.requested_by}
    company={{ to: `/companies/${request.company_id}` }}
  />
)
