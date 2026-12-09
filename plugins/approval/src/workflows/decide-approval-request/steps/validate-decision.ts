import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type {
  ApprovalRequestStatus,
  CompanyMembership,
} from "@waylo-commerce/types"
import { cartSnapshotHash } from "../../../approvals/cart-snapshot"
import {
  getApprovalSettings,
  loadApprovalCart,
} from "../../../approvals/evaluate-cart-approval"
import { approvalError, approvalRequestNotFound } from "../../../errors"
import { APPROVAL_MODULE } from "../../../modules/approval"
import type ApprovalModuleService from "../../../modules/approval/service"

export type Decision = "approved" | "rejected"

export type ValidateDecisionStepInput = {
  approval_request_id: string
  decision: Decision
  membership: CompanyMembership
}

export type DecisionPlan = {
  approval_request_id: string
  cart_id: string
  company_id: string
  employee_id: string
  // The cart no longer matches what was requested: the decision isn't
  // recorded and the request is invalidated instead.
  cart_changed: boolean
  // Set when this decision settles the request.
  next_status: Extract<
    ApprovalRequestStatus,
    "approved" | "rejected" | "invalidated"
  > | null
}

// The request must be in the approver's company and still pending, and the
// cart must still match the snapshot the approver is deciding on. One
// rejection settles it; approvals settle it at `required_approvals`.
// Read-only.
export const validateDecisionStep = createStep(
  "validate-decision",
  async (input: ValidateDecisionStepInput, { container }) => {
    const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
    const [request] = await approvals.listApprovalRequests(
      { id: input.approval_request_id },
      { relations: ["decisions"], take: 1 }
    )

    if (!request || request.company_id !== input.membership.company_id) {
      throw approvalRequestNotFound(input.approval_request_id)
    }

    if (
      request.status !== "pending" ||
      new Date(request.expires_at) <= new Date()
    ) {
      throw approvalError("approval_not_pending")
    }

    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const [settings, cart, { data: requesters }] = await Promise.all([
      getApprovalSettings(container, request.company_id),
      loadApprovalCart(container, request.cart_id),
      query.graph({
        entity: "employee",
        fields: ["id", "customer_id"],
        filters: {
          id: [
            request.requested_by,
            input.membership.employee_id,
            ...(request.decisions ?? []).map((decision) => decision.employee_id),
          ],
        },
      }),
    ])
    const employees: { id: string; customer_id: string }[] = requesters
    const customerOf = new Map(
      employees.map((row) => [row.id, row.customer_id])
    )
    // Compared by customer, so someone removed and re-added under a new
    // employee row still can't decide their own request.
    const isOwnRequest =
      customerOf.get(request.requested_by) ===
      customerOf.get(input.membership.employee_id)

    if (isOwnRequest && !settings.allow_self_approval) {
      throw approvalError("self_approval")
    }

    // The order was placed without this approval (the policy stopped
    // applying), so there is nothing left to decide.
    if (cart?.completed_at) {
      throw approvalError("approval_not_pending")
    }

    if (!cart || cartSnapshotHash(cart) !== request.cart_snapshot_hash) {
      return new StepResponse<DecisionPlan>({
        approval_request_id: request.id,
        cart_id: request.cart_id,
        company_id: request.company_id,
        employee_id: input.membership.employee_id,
        cart_changed: true,
        next_status: "invalidated",
      })
    }

    const decisions = request.decisions ?? []

    const actorCustomer = customerOf.get(input.membership.employee_id)

    if (
      decisions.some(
        (decision) =>
          decision.employee_id === input.membership.employee_id ||
          customerOf.get(decision.employee_id) === actorCustomer
      )
    ) {
      throw approvalError("already_decided")
    }

    const approvalsAfter =
      decisions.filter((decision) => decision.decision === "approved").length +
      (input.decision === "approved" ? 1 : 0)
    const plan: DecisionPlan = {
      approval_request_id: request.id,
      cart_id: request.cart_id,
      company_id: request.company_id,
      employee_id: input.membership.employee_id,
      cart_changed: false,
      next_status:
        input.decision === "rejected"
          ? "rejected"
          : approvalsAfter >= request.required_approvals
            ? "approved"
            : null,
    }

    return new StepResponse(plan)
  }
)
