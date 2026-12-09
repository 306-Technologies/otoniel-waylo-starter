import type { QuoteStatus } from "./types"

export const QUOTE_STATUS: Record<
  QuoteStatus,
  { label: string; color: "green" | "orange" | "red" | "blue" | "grey" }
> = {
  pending_merchant: { label: "Awaiting you", color: "orange" },
  pending_customer: { label: "Sent to buyer", color: "blue" },
  accepted: { label: "Accepted", color: "green" },
  customer_rejected: { label: "Rejected by buyer", color: "red" },
  merchant_rejected: { label: "Rejected", color: "red" },
  expired: { label: "Expired", color: "grey" },
}

export const QUOTE_STATUSES = Object.keys(QUOTE_STATUS).filter(
  (status): status is QuoteStatus => status in QUOTE_STATUS
)

export function isQuoteStatus(value: string): value is QuoteStatus {
  return QUOTE_STATUSES.some((status) => status === value)
}

// Order edit routes refuse changes in any other status.
export const canEditQuote = (status: QuoteStatus) => status === "pending_merchant"

export const canRejectQuote = (status: QuoteStatus) =>
  status === "pending_merchant" || status === "pending_customer"
