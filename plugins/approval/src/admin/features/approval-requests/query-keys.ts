import type { ListApprovalRequestsQuery } from "./types"

export const approvalRequestKeys = {
  all: ["approval-requests"] as const,
  list: (query: ListApprovalRequestsQuery) =>
    [...approvalRequestKeys.all, "list", query] as const,
  detail: (id: string) => [...approvalRequestKeys.all, "detail", id] as const,
}
