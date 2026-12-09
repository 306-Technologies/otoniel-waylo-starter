import {
  acquireLockStep,
  emitEventStep,
  releaseLockStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { assertCompanyPermissionStep } from "@waylo-commerce/company/workflows"
import { toApprovalEvent } from "../../approvals/approval-event"
import { updateApprovalRequestsStep } from "../shared-steps/update-approval-requests"
import { createApprovalRequestStep } from "./steps/create-approval-request"
import { validateApprovalRequestStep } from "./steps/validate-approval-request"

export type RequestCartApprovalInput = {
  cart_id: string
  customer_id: string
}

// A buyer sends their cart to the company's approvers (ADR 0005). The
// request stores the cart's snapshot hash; the cart is locked while pending.
// Holds Medusa's own cart lock from reading the cart to saving the request,
// so no cart change lands between the hash and the lock taking effect.
export const requestCartApprovalWorkflow = createWorkflow(
  "request-cart-approval",
  function (input: RequestCartApprovalInput) {
    const membership = assertCompanyPermissionStep({
      customer_id: input.customer_id,
      permission: "shop",
      requireActiveCompany: true,
    })
    acquireLockStep({ key: input.cart_id, timeout: 2, ttl: 10 })

    const validateInput = transform({ input, membership }, (data) => ({
      cart_id: data.input.cart_id,
      customer_id: data.input.customer_id,
      membership: data.membership,
    }))
    const plan = validateApprovalRequestStep(validateInput)

    const expiredIds = transform({ plan }, ({ plan }) => plan.expired_request_ids)
    const expired = updateApprovalRequestsStep({
      ids: expiredIds,
      status: "expired",
      from: ["pending"],
    })
    const invalidatedIds = transform(
      { plan },
      ({ plan }) => plan.invalidated_request_ids
    )
    const invalidated = updateApprovalRequestsStep({
      ids: invalidatedIds,
      status: "invalidated",
      from: ["approved"],
    }).config({ name: "invalidate-stale-approval-requests" })

    const createInput = transform({ plan }, ({ plan }) => ({
      cart_id: plan.cart_id,
      company_id: plan.company_id,
      requested_by: plan.requested_by,
      reasons: plan.reasons,
      required_approvals: plan.required_approvals,
      cart_snapshot_hash: plan.cart_snapshot_hash,
      cart_total: plan.cart_total,
      currency_code: plan.currency_code,
      expires_at: plan.expires_at,
    }))
    const request = createApprovalRequestStep(createInput)

    releaseLockStep({ key: input.cart_id })

    const events = transform(
      { request, expired, invalidated },
      ({ request, expired, invalidated }) => ({
        created: toApprovalEvent(request),
        expired: expired.map(toApprovalEvent),
        invalidated: invalidated.map(toApprovalEvent),
      })
    )

    emitEventStep({
      eventName: "approval-request.created",
      data: transform({ events }, ({ events }) => events.created),
    })
    emitEventStep({
      eventName: "approval-request.expired",
      data: transform({ events }, ({ events }) => events.expired),
    }).config({ name: "emit-stale-approval-requests-expired" })
    emitEventStep({
      eventName: "approval-request.invalidated",
      data: transform({ events }, ({ events }) => events.invalidated),
    }).config({ name: "emit-stale-approval-requests-invalidated" })

    return new WorkflowResponse(request)
  }
)
