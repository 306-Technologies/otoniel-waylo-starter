import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { approvalError } from "../../errors"
import type { ApprovalRequestStatus } from "@waylo-commerce/types"
import { APPROVAL_MODULE } from "../../modules/approval"
import type ApprovalModuleService from "../../modules/approval/service"

export type UpdateApprovalRequestsStepInput = {
  ids: string[]
  status: ApprovalRequestStatus
  // Only rows still in one of these statuses change, so a concurrent change
  // (a rejection, an expiry) is never overwritten.
  from: ApprovalRequestStatus[]
  // Fail instead of skipping when a row is no longer in `from`.
  required?: boolean
}

export const updateApprovalRequestsStep = createStep(
  "update-approval-requests",
  async (input: UpdateApprovalRequestsStepInput, { container }) => {
    if (!input.ids.length) {
      return new StepResponse([], [])
    }

    const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
    const previous = await approvals.listApprovalRequests(
      { id: input.ids, status: input.from },
      { select: ["id", "status"] }
    )

    if (input.required && previous.length < input.ids.length) {
      throw approvalError("approval_not_pending")
    }

    if (!previous.length) {
      return new StepResponse([], [])
    }

    const updated = await approvals.updateApprovalRequests(
      previous.map(({ id }) => ({ id, status: input.status }))
    )

    return new StepResponse(
      updated,
      previous.map(({ id, status }) => ({ id, status }))
    )
  },
  async (previous, { container }) => {
    if (!previous?.length) {
      return
    }

    const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
    await approvals.updateApprovalRequests(previous)
  }
)
