import { MedusaError } from "@medusajs/framework/utils"
import type { ApprovalErrorCode } from "@waylo-commerce/types"

// Approval rule failures carry a stable `code` (ApprovalErrorCode in the
// spec). Medusa keeps custom codes on 400 and 403 only, so use those types.
const RULE_ERRORS = {
  approval_required: {
    type: MedusaError.Types.NOT_ALLOWED,
    message:
      "This cart needs approval from your company before checkout. Request approval, or request it again if the cart changed.",
  },
  approval_not_needed: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "This cart doesn't need approval.",
  },
  approval_request_open: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "This cart already has an approval request.",
  },
  cart_locked: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "This cart is waiting for approval, so it can't be changed.",
  },
  approval_not_pending: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "This request has already been decided or has expired.",
  },
  self_approval: {
    type: MedusaError.Types.FORBIDDEN,
    message: "You can't decide your own approval request.",
  },
  already_decided: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "You have already decided this request.",
  },
  cart_empty: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "The cart has no items to approve.",
  },
} as const satisfies Record<
  ApprovalErrorCode,
  { type: string; message: string }
>

export function approvalError(code: ApprovalErrorCode, message?: string) {
  const rule = RULE_ERRORS[code]
  return new MedusaError(rule.type, message ?? rule.message, code)
}

export function approvalRequestNotFound(id: string) {
  return new MedusaError(
    MedusaError.Types.NOT_FOUND,
    `Approval request with id ${id} was not found`
  )
}
