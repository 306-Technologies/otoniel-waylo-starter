import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { APPROVAL_MODULE } from "../../../modules/approval"
import type ApprovalModuleService from "../../../modules/approval/service"
import type { ApprovalEventData } from "../../../approvals/approval-event"

export const findExpiredApprovalsStep = createStep(
  "find-expired-approvals",
  async (input: { now: Date }, { container }) => {
    const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
    const expired = await approvals.listApprovalRequests(
      { status: "pending", expires_at: { $lte: input.now } },
      { select: ["id", "cart_id", "company_id"] }
    )
    const data: ApprovalEventData[] = expired.map(
      ({ id, cart_id, company_id }) => ({ id, cart_id, company_id })
    )

    return new StepResponse(data)
  }
)
