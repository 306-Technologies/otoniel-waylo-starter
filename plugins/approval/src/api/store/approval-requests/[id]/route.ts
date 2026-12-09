import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { assertCompanyPermission } from "@waylo-commerce/company/membership"
import type { ApprovalRequest } from "@waylo-commerce/types"
import {
  getRequestMembership,
  visibleApprovalFilters,
} from "../../../../approvals/request-membership"
import { retrieveApprovalRequest } from "../../../projections/approval-request"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ approval_request: ApprovalRequest }>
) {
  const membership = assertCompanyPermission(getRequestMembership(req), {
    permission: "any",
    requireActiveCompany: false,
  })

  res.status(200).json({
    approval_request: await retrieveApprovalRequest(req.scope, {
      ...visibleApprovalFilters(membership),
      id: req.params.id,
    }),
  })
}
