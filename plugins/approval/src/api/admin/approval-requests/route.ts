import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { ApprovalRequest } from "@waylo-commerce/types"
import type { AdminListApprovalRequestsQuery } from "../../../schemas/approvals"
import { listApprovalRequests } from "../../projections/approval-request"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, AdminListApprovalRequestsQuery>,
  res: MedusaResponse<{
    approval_requests: ApprovalRequest[]
    count: number
    limit: number
    offset: number
  }>
) {
  const { skip = 0, take, order } = req.queryConfig.pagination
  const { status, company_id } = req.validatedQuery
  const { approval_requests, count } = await listApprovalRequests(
    req.scope,
    { ...(status ? { status } : {}), ...(company_id ? { company_id } : {}) },
    { skip, take, order }
  )

  res.status(200).json({
    approval_requests,
    count,
    limit: take ?? approval_requests.length,
    offset: skip,
  })
}
