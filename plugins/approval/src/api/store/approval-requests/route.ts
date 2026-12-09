import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { assertCompanyPermission } from "@waylo-commerce/company/membership"
import type { ApprovalRequest } from "@waylo-commerce/types"
import {
  getRequestMembership,
  visibleApprovalFilters,
} from "../../../approvals/request-membership"
import type { ListApprovalRequestsQuery } from "../../../schemas/approvals"
import { listApprovalRequests } from "../../projections/approval-request"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListApprovalRequestsQuery>,
  res: MedusaResponse<{
    approval_requests: ApprovalRequest[]
    count: number
    limit: number
    offset: number
  }>
) {
  const membership = assertCompanyPermission(getRequestMembership(req), {
    permission: "any",
    requireActiveCompany: false,
  })
  const { skip = 0, take, order } = req.queryConfig.pagination
  const { approval_requests, count } = await listApprovalRequests(
    req.scope,
    {
      ...(req.validatedQuery.status ? { status: req.validatedQuery.status } : {}),
      ...visibleApprovalFilters(membership),
    },
    { skip, take, order }
  )

  res.status(200).json({
    approval_requests,
    count,
    limit: take ?? approval_requests.length,
    offset: skip,
  })
}
