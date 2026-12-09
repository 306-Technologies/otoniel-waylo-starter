import {
  acquireLockStep,
  emitEventStep,
  releaseLockStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { assertCompanyPermissionStep } from "@waylo-commerce/company/workflows"
import {
  updateApprovalRequestsStep,
  type UpdateApprovalRequestsStepInput,
} from "../shared-steps/update-approval-requests"
import { createDecisionStep } from "./steps/create-decision"
import { validateDecisionStep, type Decision } from "./steps/validate-decision"

export type DecideApprovalRequestInput = {
  approval_request_id: string
  customer_id: string
  decision: Decision
  note?: string
}

// An approver in the request's company records a decision. Holds a lock on
// the request so two approvers can't both settle it.
export const decideApprovalRequestWorkflow = createWorkflow(
  "decide-approval-request",
  function (input: DecideApprovalRequestInput) {
    const membership = assertCompanyPermissionStep({
      customer_id: input.customer_id,
      permission: "approve",
      requireActiveCompany: true,
    })
    const lockKey = transform(
      { input },
      ({ input }) => `approval-request:${input.approval_request_id}`,
    )

    acquireLockStep({ key: lockKey, timeout: 5, ttl: 30 })

    const validateInput = transform({ input, membership }, (data) => ({
      approval_request_id: data.input.approval_request_id,
      decision: data.input.decision,
      membership: data.membership,
    }))
    const plan = validateDecisionStep(validateInput)

    const decisionInput = transform({ input, plan }, ({ input, plan }) => ({
      approval_request_id: plan.approval_request_id,
      employee_id: plan.employee_id,
      decision: input.decision,
      note: input.note ?? null,
    }))
    when(
      "decision-recorded",
      { plan },
      ({ plan }) => !plan.cart_changed,
    ).then(() => {
      createDecisionStep(decisionInput)
    })

    const eventData = transform({ plan }, ({ plan }) => ({
      id: plan.approval_request_id,
      cart_id: plan.cart_id,
      company_id: plan.company_id,
    }))

    when(
      "approval-request-settled",
      { plan },
      ({ plan }) => !!plan.next_status,
    ).then(() => {
      const update = transform(
        { plan },
        ({ plan }): UpdateApprovalRequestsStepInput => ({
          ids: [plan.approval_request_id],
          status: plan.next_status ?? "pending",
          from: ["pending"],
          required: true,
        }),
      )
      updateApprovalRequestsStep(update)
    })

    releaseLockStep({ key: lockKey })

    when(
      "approval-request-approved",
      { plan },
      ({ plan }) => plan.next_status === "approved",
    ).then(() => {
      emitEventStep({
        eventName: "approval-request.approved",
        data: eventData,
      }).config({ name: "emit-approval-request-approved" })
    })

    when(
      "approval-request-cart-changed",
      { plan },
      ({ plan }) => plan.cart_changed,
    ).then(() => {
      emitEventStep({
        eventName: "approval-request.invalidated",
        data: eventData,
      }).config({ name: "emit-approval-request-invalidated" })
    })

    when(
      "approval-request-rejected",
      { plan },
      ({ plan }) => plan.next_status === "rejected",
    ).then(() => {
      emitEventStep({
        eventName: "approval-request.rejected",
        data: eventData,
      }).config({ name: "emit-approval-request-rejected" })
    })

    return new WorkflowResponse(plan)
  },
)
