import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import { getCompanyMembership } from "@waylo-commerce/company/membership"
import type {
  ApprovalReason,
  B2BBlockingCode,
  CartB2BStatus,
  EmployeeSpending,
} from "@waylo-commerce/types"
import { retrieveApprovalRequest } from "../api/projections/approval-request"
import {
  evaluateCartApproval,
  getLatestApprovalRequest,
  loadApprovalCart,
} from "./evaluate-cart-approval"

// What checkout would say about this cart now (ADR 0008). The rules are the
// ones the checkout hooks enforce; this only reports them.
export async function getCartB2BStatus(
  container: MedusaContainer,
  cartId: string,
  customerId: string
): Promise<CartB2BStatus> {
  const cart = await loadApprovalCart(container, cartId)

  if (!cart || cart.customer_id !== customerId) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Cart with id ${cartId} was not found`
    )
  }

  const [membership, latest] = await Promise.all([
    getCompanyMembership(container, customerId),
    getLatestApprovalRequest(container, cartId),
  ])
  const blocking: B2BBlockingCode[] = []
  let reasons: ApprovalReason[] = []
  let spending: EmployeeSpending | null = null
  let snapshotHash: string | null = null

  if (membership || cart.company) {
    const member =
      membership &&
      membership.status === "active" &&
      membership.permissions.includes("shop") &&
      (!cart.company || cart.company.id === membership.company_id)
        ? membership
        : null

    if (!member) {
      blocking.push("permission_denied")
    } else if (member.company_status !== "active") {
      blocking.push("company_not_active")
    }

    if (member) {
      const evaluation = await evaluateCartApproval(container, cart, member, customerId)
      reasons = evaluation.reasons
      spending = evaluation.spending
      snapshotHash = evaluation.snapshot_hash

      if (evaluation.spending_breach === "spending_limit_currency_mismatch") {
        blocking.push("spending_limit_currency_mismatch")
      } else if (
        evaluation.spending_breach === "spending_limit_exceeded" &&
        evaluation.spending.over_limit_action === "block"
      ) {
        blocking.push("spending_limit_exceeded")
      }
    }
  }

  const pending =
    latest?.status === "pending" && new Date(latest.expires_at) > new Date()

  // Same order as the checkout check: no approval needed means no block.
  if (reasons.length && pending) {
    blocking.push("cart_locked")
  } else if (
    reasons.length &&
    !(latest?.status === "approved" && latest.cart_snapshot_hash === snapshotHash)
  ) {
    blocking.push("approval_required")
  }

  return {
    cart_id: cart.id,
    can_checkout: blocking.length === 0,
    blocking,
    approval: {
      required: reasons.length > 0,
      reasons,
      request: latest
        ? await retrieveApprovalRequest(container, { id: latest.id })
        : null,
    },
    spending,
  }
}
