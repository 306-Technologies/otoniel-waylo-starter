import { B2BCart } from "@/types"

// Reads the backend's b2b-status for the cart. Never decides anything itself.
export const getCartApprovalStatus = (cart: B2BCart | null) => {
  const status = cart?.b2b_status ?? null
  const request = status?.approval.request ?? null
  const blocking = status?.blocking ?? []

  return {
    status,
    request,
    isPendingApproval: blocking.includes("cart_locked"),
    needsApproval: blocking.includes("approval_required"),
    isApproved: request?.status === "approved" && !blocking.includes("approval_required"),
    isRejected: request?.status === "rejected",
    isInvalidated: request?.status === "invalidated",
    isCompleted: Boolean(cart?.completed_at),
  }
}
