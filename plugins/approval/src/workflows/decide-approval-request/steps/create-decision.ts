import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { APPROVAL_MODULE } from "../../../modules/approval"
import type ApprovalModuleService from "../../../modules/approval/service"

export type CreateDecisionStepInput = {
  approval_request_id: string
  employee_id: string
  decision: "approved" | "rejected"
  note: string | null
}

export const createDecisionStep = createStep(
  "create-decision",
  async (input: CreateDecisionStepInput, { container }) => {
    const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
    const decision = await approvals.createApprovalDecisions(input)

    return new StepResponse(decision, decision.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
    await approvals.deleteApprovalDecisions(id)
  }
)
