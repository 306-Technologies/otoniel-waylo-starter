import type { AdminApiComponents, AdminApiOperations } from "@waylo-commerce/types"

type Schemas = AdminApiComponents["schemas"]

export type ApprovalRequest = Schemas["ApprovalRequest"]
export type ApprovalRequestStatus = Schemas["ApprovalRequestStatus"]
export type ApprovalReason = Schemas["ApprovalReason"]
export type ApprovalPerson = Schemas["ApprovalPerson"]
export type ListApprovalRequestsResponse =
  AdminApiOperations["adminListApprovalRequests"]["responses"]["200"]["content"]["application/json"]
export type ApprovalRequestResponse = { approval_request: ApprovalRequest }
export type ListApprovalRequestsQuery = {
  limit: number
  offset: number
  order?: string
  status?: ApprovalRequestStatus[]
}
