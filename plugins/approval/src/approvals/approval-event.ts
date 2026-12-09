export type ApprovalEventData = { id: string; cart_id: string; company_id: string }

// The payload of every approval-request.* event (ids only).
export function toApprovalEvent({
  id,
  cart_id,
  company_id,
}: ApprovalEventData): ApprovalEventData {
  return { id, cart_id, company_id }
}
