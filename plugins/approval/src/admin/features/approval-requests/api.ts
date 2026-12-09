import { sdk } from "../../lib/sdk"
import type {
  ApprovalRequestResponse,
  ListApprovalRequestsQuery,
  ListApprovalRequestsResponse,
} from "./types"

export const approvalRequestsApi = {
  list: (query: ListApprovalRequestsQuery) =>
    sdk.client.fetch<ListApprovalRequestsResponse>("/admin/approval-requests", {
      query,
    }),
  retrieve: (id: string) =>
    sdk.client.fetch<ApprovalRequestResponse>(`/admin/approval-requests/${id}`),
}
