import type { QuoteStatus } from "@waylo-commerce/types"
import {
  invalidQuoteTransitionError,
  quoteClosedError,
  quoteRuleError,
} from "../errors"

// The quote state machine (ADR 0006). Every status change goes through
// assertQuoteTransition.
const ALLOWED: Record<QuoteStatus, QuoteStatus[]> = {
  pending_merchant: ["pending_customer", "merchant_rejected"],
  pending_customer: [
    "accepted",
    "customer_rejected",
    "merchant_rejected",
    "pending_merchant",
    "expired",
  ],
  customer_rejected: ["pending_merchant", "expired"],
  accepted: [],
  merchant_rejected: [],
  expired: [],
}

const MESSAGE_STATUSES: QuoteStatus[] = [
  "pending_merchant",
  "pending_customer",
  "customer_rejected",
]

export type QuoteState = {
  status: QuoteStatus
  expires_at: Date | string | null
}

export function isPastExpiry(quote: QuoteState, now: Date): boolean {
  return quote.expires_at !== null && new Date(quote.expires_at) <= now
}

// Expiry is checked here too, so a quote past expires_at is refused before
// the job has marked it expired. Only the job's own move to expired skips it.
export function assertQuoteTransition(
  quote: QuoteState,
  to: QuoteStatus,
  now: Date
): void {
  if (!ALLOWED[quote.status].includes(to)) {
    throw invalidQuoteTransitionError(quote.status, to)
  }

  if (to === "expired") {
    if (!isPastExpiry(quote, now)) {
      throw invalidQuoteTransitionError(quote.status, to)
    }
    return
  }

  if (isPastExpiry(quote, now)) {
    throw quoteRuleError("quote_expired")
  }
}

export function assertQuoteAcceptsMessages(quote: QuoteState, now: Date): void {
  if (!MESSAGE_STATUSES.includes(quote.status)) {
    throw quoteClosedError(quote.status)
  }

  if (isPastExpiry(quote, now)) {
    throw quoteRuleError("quote_expired")
  }
}
