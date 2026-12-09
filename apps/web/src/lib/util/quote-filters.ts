import type { QuoteStatus, StoreQuote } from "@/types"

/** The Quotes page's status chips. Declined covers a refusal from either side. */
export const QUOTE_FILTERS = {
  pending_merchant: {
    label: "Awaiting the seller",
    statuses: ["pending_merchant"],
  },
  pending_customer: { label: "Awaiting you", statuses: ["pending_customer"] },
  accepted: { label: "Accepted", statuses: ["accepted"] },
  expired: { label: "Expired", statuses: ["expired"] },
  declined: {
    label: "Declined",
    statuses: ["merchant_rejected", "customer_rejected"],
  },
} as const satisfies Record<
  string,
  { label: string; statuses: readonly QuoteStatus[] }
>
export type QuoteFilter = keyof typeof QUOTE_FILTERS

export const QUOTE_FILTER_KEYS = Object.keys(QUOTE_FILTERS) as QuoteFilter[]

export const quoteMatchesFilter = (quote: StoreQuote, filter: QuoteFilter) =>
  (QUOTE_FILTERS[filter].statuses as readonly QuoteStatus[]).includes(
    quote.status
  )

/** Quotes whose number or one of whose SKUs contains the search. */
export const searchQuotes = (quotes: StoreQuote[], query: string) => {
  const needle = query.trim().toLowerCase().replace(/^#/, "")
  if (!needle) return quotes
  return quotes.filter(
    (quote) =>
      String(quote.draft_order.display_id).includes(needle) ||
      (quote.draft_order.items ?? []).some((item) =>
        item.variant_sku?.toLowerCase().includes(needle)
      )
  )
}

export const isOpenQuote = (quote: StoreQuote) =>
  quote.status === "pending_merchant" || quote.status === "pending_customer"

/**
 * "3 open · €3,839.00 · all awaiting the seller" under the Quotes title. The total is left out
 * when open quotes are in more than one currency.
 */
export const openQuotesSummary = (
  quotes: StoreQuote[],
  formatMoney: (amount: number, currencyCode: string) => string
) => {
  const open = quotes.filter(isOpenQuote)
  if (!open.length) return "No open quotes"

  const currencies = new Set(
    open.map((quote) => quote.draft_order.currency_code)
  )
  const total =
    currencies.size === 1
      ? formatMoney(
          open.reduce((sum, quote) => sum + quote.draft_order.total, 0),
          open[0].draft_order.currency_code
        )
      : null
  const awaitingYou = open.filter(
    (quote) => quote.status === "pending_customer"
  ).length
  const state =
    awaitingYou === 0
      ? open.length === 1
        ? "awaiting the seller"
        : "all awaiting the seller"
      : `${awaitingYou} awaiting your reply`

  return [`${open.length} open`, total, state].filter(Boolean).join(" · ")
}

/** When the seller last wrote, else when the quote last changed once the seller has acted. */
export const lastQuoteUpdate = (
  quote: StoreQuote,
  formatDate: (date: string) => string
) => {
  const sellerMessages = quote.messages
    .filter((message) => message.admin_id)
    .map((message) => message.created_at)
    .sort()
  const lastReply = sellerMessages.at(-1)
  if (lastReply) return `Seller replied ${formatDate(lastReply)}`
  return quote.status === "pending_merchant"
    ? "No reply yet"
    : `Updated ${formatDate(quote.updated_at)}`
}
