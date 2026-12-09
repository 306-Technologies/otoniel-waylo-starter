import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { toApprovalEvent } from "../../approvals/approval-event"
import { updateApprovalRequestsStep } from "../shared-steps/update-approval-requests"
import { findChangedApprovalsStep } from "./steps/find-changed-approvals"

// A cart changed after approval: the approval no longer applies, so mark it
// invalidated and tell the buyer why (ADR 0005). Checkout would refuse the
// cart anyway, because the hash no longer matches.
export const invalidateApprovalRequestsWorkflow = createWorkflow(
  "invalidate-approval-requests",
  function (input: { cart_id: string }) {
    const changed = findChangedApprovalsStep(input)
    const ids = transform({ changed }, ({ changed }) =>
      changed.map((request) => request.id)
    )

    const updated = updateApprovalRequestsStep({
      ids,
      status: "invalidated",
      from: ["approved"],
    })
    const eventData = transform({ updated }, ({ updated }) =>
      updated.map(toApprovalEvent)
    )

    emitEventStep({ eventName: "approval-request.invalidated", data: eventData })

    return new WorkflowResponse(eventData)
  }
)
