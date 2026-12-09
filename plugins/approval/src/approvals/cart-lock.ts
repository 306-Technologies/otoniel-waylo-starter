import type { MedusaContainer } from "@medusajs/framework/types"
import type { ApprovalRequestStatus } from "@waylo-commerce/types"
import { approvalError } from "../errors"
import { APPROVAL_MODULE } from "../modules/approval"
import type ApprovalModuleService from "../modules/approval/service"

// A pending request locks the cart. For a customer transfer an approved one
// does too, so nobody else completes the cart on that approval. A pending
// request past its expiry no longer locks, even before the job marks it.
export async function assertCartUnlocked(
  container: MedusaContainer,
  cartId: string,
  { includeApproved = false }: { includeApproved?: boolean } = {}
): Promise<void> {
  const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
  const statuses: ApprovalRequestStatus[] = includeApproved
    ? ["pending", "approved"]
    : ["pending"]
  const open = await approvals.listApprovalRequests(
    { cart_id: cartId, status: statuses },
    { select: ["id", "status", "expires_at"] }
  )
  const now = Date.now()
  const locking = open.some(
    (request) =>
      request.status === "approved" ||
      new Date(request.expires_at).getTime() > now
  )

  if (locking) {
    throw approvalError("cart_locked")
  }
}
