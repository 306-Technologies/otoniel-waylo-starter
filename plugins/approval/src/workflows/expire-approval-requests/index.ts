import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { toApprovalEvent } from "../../approvals/approval-event"
import { updateApprovalRequestsStep } from "../shared-steps/update-approval-requests"
import { findExpiredApprovalsStep } from "./steps/find-expired-approvals"

// Pending requests nobody decided within `approval.request_ttl_hours` expire,
// which unlocks their carts.
export const expireApprovalRequestsWorkflow = createWorkflow(
  "expire-approval-requests",
  function (input: { now: Date }) {
    const expired = findExpiredApprovalsStep(input)
    const ids = transform({ expired }, ({ expired }) =>
      expired.map((request) => request.id)
    )

    const updated = updateApprovalRequestsStep({
      ids,
      status: "expired",
      from: ["pending"],
    })
    const eventData = transform({ updated }, ({ updated }) =>
      updated.map(toApprovalEvent)
    )

    emitEventStep({ eventName: "approval-request.expired", data: eventData })

    return new WorkflowResponse(eventData)
  }
)
