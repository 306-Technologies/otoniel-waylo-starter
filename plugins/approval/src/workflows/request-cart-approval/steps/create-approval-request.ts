import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { ApprovalReason } from "@waylo-commerce/types"
import { APPROVAL_MODULE } from "../../../modules/approval"
import type ApprovalModuleService from "../../../modules/approval/service"

export type CreateApprovalRequestStepInput = {
  cart_id: string
  company_id: string
  requested_by: string
  reasons: ApprovalReason[]
  required_approvals: number
  cart_snapshot_hash: string
  cart_total: number
  currency_code: string
  expires_at: Date
}

export const createApprovalRequestStep = createStep(
  "create-approval-request",
  async (input: CreateApprovalRequestStepInput, { container }) => {
    const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
    const request = await approvals.createApprovalRequests(input)

    return new StepResponse(request, request.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
    await approvals.deleteApprovalRequests(id)
  }
)
