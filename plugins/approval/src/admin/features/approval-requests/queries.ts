import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { approvalRequestsApi } from "./api"
import { approvalRequestKeys } from "./query-keys"
import type { ListApprovalRequestsQuery } from "./types"

export function useApprovalRequests(query: ListApprovalRequestsQuery) {
  return useQuery({
    queryKey: approvalRequestKeys.list(query),
    queryFn: () => approvalRequestsApi.list(query),
    placeholderData: keepPreviousData,
  })
}

export function useApprovalRequest(id: string) {
  return useQuery({
    queryKey: approvalRequestKeys.detail(id),
    queryFn: () => approvalRequestsApi.retrieve(id),
  })
}
