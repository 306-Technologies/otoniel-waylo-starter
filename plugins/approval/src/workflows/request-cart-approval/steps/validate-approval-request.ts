import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { ApprovalReason, CompanyMembership } from "@waylo-commerce/types"
import {
  evaluateCartApproval,
  loadApprovalCart,
} from "../../../approvals/evaluate-cart-approval"
import { approvalError } from "../../../errors"
import { APPROVAL_MODULE } from "../../../modules/approval"
import type ApprovalModuleService from "../../../modules/approval/service"

export type ValidateApprovalRequestStepInput = {
  cart_id: string
  customer_id: string
  membership: CompanyMembership
}

export type ApprovalRequestPlan = {
  cart_id: string
  company_id: string
  requested_by: string
  reasons: ApprovalReason[]
  required_approvals: number
  cart_snapshot_hash: string
  cart_total: number
  currency_code: string
  expires_at: Date
  // Open requests that no longer hold: pending past expiry, or approved for
  // a cart that has since changed. Not every cart change emits
  // cart.updated (promotions don't), so this can't rely on the subscriber.
  expired_request_ids: string[]
  invalidated_request_ids: string[]
}

// The cart must be the caller's, in their company, not checked out, with
// items, need approval, and have no open request that still holds. Stale
// requests are returned so the workflow closes them first. Read-only.
export const validateApprovalRequestStep = createStep(
  "validate-approval-request",
  async (input: ValidateApprovalRequestStepInput, { container }) => {
    const cart = await loadApprovalCart(container, input.cart_id)
    const notFound = new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Cart with id ${input.cart_id} was not found`
    )

    if (!cart || cart.customer_id !== input.customer_id) {
      throw notFound
    }

    if (cart.company && cart.company.id !== input.membership.company_id) {
      throw notFound
    }

    if (cart.completed_at) {
      throw notFound
    }

    if (!cart.items.length) {
      throw approvalError("cart_empty")
    }

    const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
    const open = await approvals.listApprovalRequests(
      { cart_id: cart.id, status: ["pending", "approved"] },
      { select: ["id", "status", "expires_at", "cart_snapshot_hash"] }
    )
    const evaluation = await evaluateCartApproval(
      container,
      cart,
      input.membership,
      input.customer_id
    )
    const now = new Date()
    const expired = open.filter(
      (request) =>
        request.status === "pending" && new Date(request.expires_at) <= now
    )
    const invalidated = open.filter(
      (request) =>
        request.status === "approved" && request.cart_snapshot_hash !== evaluation.snapshot_hash
    )

    if (open.length > expired.length + invalidated.length) {
      throw approvalError("approval_request_open")
    }

    if (!evaluation.reasons.length) {
      throw approvalError("approval_not_needed")
    }

    const plan: ApprovalRequestPlan = {
      cart_id: cart.id,
      company_id: input.membership.company_id,
      requested_by: input.membership.employee_id,
      reasons: evaluation.reasons,
      required_approvals: evaluation.settings.required_approvals,
      cart_snapshot_hash: evaluation.snapshot_hash,
      cart_total: evaluation.cart_total,
      currency_code: cart.currency_code,
      expires_at: new Date(
        now.getTime() + evaluation.settings.request_ttl_hours * 3600 * 1000
      ),
      expired_request_ids: expired.map((request) => request.id),
      invalidated_request_ids: invalidated.map((request) => request.id),
    }

    return new StepResponse(plan)
  }
)
