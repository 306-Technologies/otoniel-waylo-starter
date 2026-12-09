import { MedusaError } from "@medusajs/framework/utils"
import type { QuoteErrorCode, QuoteStatus } from "@waylo-commerce/types"

// Quote rule failures carry a stable `code` (QuoteErrorCode in the spec).
// Medusa keeps custom codes on 400 and 403 only, so use those types.
const RULE_ERRORS = {
  quotes_disabled: {
    type: MedusaError.Types.FORBIDDEN,
    message: "Quotes are not enabled for this store.",
  },
  quote_expired: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "This quote has expired.",
  },
  cart_empty: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "The cart has no items to quote.",
  },
  cart_completed: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "The cart has already been checked out.",
  },
  cart_quoted: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "A quote was requested for this cart, so it can't be quoted again or checked out.",
  },
  item_not_in_quote: {
    type: MedusaError.Types.INVALID_DATA,
    message: "The item is not a line on this quote.",
  },
  quote_not_editable: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "This draft order belongs to a quote and can't be changed this way now.",
  },
} as const satisfies Record<
  Exclude<QuoteErrorCode, "invalid_quote_transition">,
  { type: string; message: string }
>

export type QuoteRuleErrorCode = keyof typeof RULE_ERRORS

export function quoteRuleError(code: QuoteRuleErrorCode) {
  const { type, message } = RULE_ERRORS[code]
  return new MedusaError(type, message, code)
}

export function invalidQuoteTransitionError(from: QuoteStatus, to: QuoteStatus) {
  return new MedusaError(
    MedusaError.Types.NOT_ALLOWED,
    `A quote can't go from ${from} to ${to}.`,
    "invalid_quote_transition"
  )
}

export function quoteClosedError(status: QuoteStatus) {
  return new MedusaError(
    MedusaError.Types.NOT_ALLOWED,
    `A quote that is ${status} can't take new messages.`,
    "invalid_quote_transition"
  )
}

export function quoteNotFoundError(id: string) {
  return new MedusaError(
    MedusaError.Types.NOT_FOUND,
    `Quote with id ${id} was not found`
  )
}
