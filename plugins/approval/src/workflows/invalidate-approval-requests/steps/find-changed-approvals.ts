import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { ApprovalEventData } from "../../../approvals/approval-event"
import { cartSnapshotHash } from "../../../approvals/cart-snapshot"
import { loadApprovalCart } from "../../../approvals/evaluate-cart-approval"
import { APPROVAL_MODULE } from "../../../modules/approval"
import type ApprovalModuleService from "../../../modules/approval/service"


// Approved requests whose cart no longer matches the approved snapshot.
// A completed cart is left alone: its approval was used. Read-only.
export const findChangedApprovalsStep = createStep(
  "find-changed-approvals",
  async (input: { cart_id: string }, { container }) => {
    const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
    const approved = await approvals.listApprovalRequests(
      { cart_id: input.cart_id, status: "approved" },
      { select: ["id", "cart_id", "company_id", "cart_snapshot_hash"] }
    )

    if (!approved.length) {
      return new StepResponse<ApprovalEventData[]>([])
    }

    const cart = await loadApprovalCart(container, input.cart_id)

    if (cart?.completed_at) {
      return new StepResponse<ApprovalEventData[]>([])
    }

    const hash = cart ? cartSnapshotHash(cart) : null
    const changed = approved
      .filter((request) => request.cart_snapshot_hash !== hash)
      .map(({ id, cart_id, company_id }) => ({ id, cart_id, company_id }))

    return new StepResponse(changed)
  }
)
