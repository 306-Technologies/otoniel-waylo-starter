import {
  registerCartTransferCheck,
  registerCheckoutCheck,
} from "@waylo-commerce/company/cart-checks"
import { approvalReasons } from "../../approvals/approval-policy"
import { assertCartUnlocked } from "../../approvals/cart-lock"
import { cartSnapshotHash } from "../../approvals/cart-snapshot"
import {
  getApprovalSettings,
  getLatestApprovalRequest,
  loadApprovalCart,
} from "../../approvals/evaluate-cart-approval"
import { approvalError } from "../../errors"

// The company plugin owns the checkout and transfer hooks (one handler per
// hook) and runs these after its own rules. Checkout needs an approved
// request matching the cart now whenever a policy applies.
registerCheckoutCheck(
  async (
    container,
    { cart, membership, spending_breach, over_limit_action }
  ) => {
    const settings = await getApprovalSettings(container, membership.company_id)
    const reasons = approvalReasons({
      settings,
      cart_total: cart.total,
      currency_code: cart.currency_code,
      spending_limit_exceeded: spending_breach === "spending_limit_exceeded",
      over_limit_action,
    })

    if (!reasons.length) {
      return
    }

    const [request, current] = await Promise.all([
      getLatestApprovalRequest(container, cart.id),
      loadApprovalCart(container, cart.id),
    ])

    if (
      request?.status === "approved" &&
      current &&
      request.cart_snapshot_hash === cartSnapshotHash(current)
    ) {
      return
    }

    if (
      request?.status === "pending" &&
      new Date(request.expires_at) > new Date()
    ) {
      throw approvalError(
        "cart_locked",
        "This cart is waiting for approval from your company."
      )
    }

    throw approvalError("approval_required")
  },
  { handlesSpendingApproval: true }
)

registerCartTransferCheck(async (container, { cart_id }) => {
  await assertCartUnlocked(container, cart_id, { includeApproved: true })
})
