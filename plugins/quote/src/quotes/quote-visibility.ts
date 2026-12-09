import type { CompanyMembership } from "@waylo-commerce/types"

export type QuoteOwner = {
  company_id: string
  customer_id: string
}

// Buyers see their own quotes; `view_company_quotes` sees the whole company's.
export function canSeeQuote(
  membership: CompanyMembership,
  customerId: string,
  quote: QuoteOwner
): boolean {
  if (quote.company_id !== membership.company_id) {
    return false
  }

  return (
    quote.customer_id === customerId ||
    membership.permissions.includes("view_company_quotes")
  )
}

export function visibleQuoteFilters(
  membership: CompanyMembership,
  customerId: string
): { company_id: string; customer_id?: string } {
  return membership.permissions.includes("view_company_quotes")
    ? { company_id: membership.company_id }
    : { company_id: membership.company_id, customer_id: customerId }
}
