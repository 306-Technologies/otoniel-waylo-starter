import { mutate } from "@/lib/data/mutate"
import * as approvals from "@/lib/data/server/approvals"
import { ApprovalRequestStatus } from "@/types/approval"
import { createServerFn } from "@tanstack/react-start"

export type { ApprovalActionResult } from "@/lib/data/server/approvals"

type ListApprovalRequestsQuery = {
  status?: ApprovalRequestStatus
  offset?: number
  limit?: number
}

const requestCartApprovalFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((cartId: string) => cartId)
  .handler(({ data }) => approvals.requestCartApproval(data))

const listApprovalRequestsFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((query: ListApprovalRequestsQuery) => query)
  .handler(({ data }) => approvals.listApprovalRequests(data))

const decideApprovalRequestFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator(
    (data: {
      approvalRequestId: string
      decision: "approved" | "rejected"
      note?: string
    }) => data
  )
  .handler(({ data }) =>
    approvals.decideApprovalRequest(
      data.approvalRequestId,
      data.decision,
      data.note
    )
  )

export const requestCartApproval = (cartId: string) =>
  mutate(() => requestCartApprovalFn({ data: cartId }))

export const listApprovalRequests = (query: ListApprovalRequestsQuery = {}) =>
  listApprovalRequestsFn({ data: query })

export const decideApprovalRequest = (
  approvalRequestId: string,
  decision: "approved" | "rejected",
  note?: string
) =>
  mutate(() =>
    decideApprovalRequestFn({ data: { approvalRequestId, decision, note } })
  )
