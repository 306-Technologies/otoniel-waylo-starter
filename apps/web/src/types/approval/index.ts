import type { StoreApiComponents } from "@waylo-commerce/types"

type Schemas = StoreApiComponents["schemas"]

export type ApprovalRequest = Schemas["ApprovalRequest"]
export type ApprovalRequestStatus = Schemas["ApprovalRequestStatus"]
export type ApprovalReason = Schemas["ApprovalReason"]
export type ApprovalPerson = Schemas["ApprovalPerson"]
export type CartB2BStatus = Schemas["CartB2BStatus"]
export type B2BBlockingCode = Schemas["B2BBlockingCode"]

export type StoreApprovalRequestResponse = { approval_request: ApprovalRequest }
export type StoreApprovalRequestsResponse = {
  approval_requests: ApprovalRequest[]
  count: number
  limit: number
  offset: number
}
