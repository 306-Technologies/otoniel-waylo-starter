import type { CatalogMode, CatalogVisibility, CompanyMembership } from "@waylo-commerce/types"

export type CatalogAccess = "full" | "no_prices" | "sign_in"

const PRICE_KEYS = new Set(["calculated_price", "prices", "price_set", "price_tiers"])
const INDEXED_PRICE = /^(min_price|max_price|original_price|on_sale)_[a-z]{3}$/
const INDEXED_PRICE_IN_TEXT = /\b(min_price|max_price|original_price|on_sale)_[a-z]{3}\b/

// A gated catalog opens to buyers of an approved company, not to any account:
// customer sign-up is open.
export function isApprovedBuyer(membership: Pick<CompanyMembership, "status" | "company_status"> | null): boolean {
  return membership?.status === "active" && membership.company_status === "active"
}

export function catalogAccess(visibility: CatalogVisibility, signedIn: boolean): CatalogAccess {
  if (signedIn || visibility === "public") {
    return "full"
  }
  return visibility === "login_to_view" ? "sign_in" : "no_prices"
}

export function cartAccess(visibility: CatalogVisibility, signedIn: boolean): CatalogAccess {
  return signedIn || visibility === "public" ? "full" : "sign_in"
}

export function isOrderingOff(mode: CatalogMode): boolean {
  return mode === "catalog_only"
}

export function isPriceKey(key: string): boolean {
  return PRICE_KEYS.has(key) || INDEXED_PRICE.test(key)
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") {
    return false
  }
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

// Search facets name their field in `field_name`, so a price facet is dropped
// whole rather than left with its stats.
export function withoutPrices(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value
      .filter((item) => !(isPlainObject(item) && typeof item.field_name === "string" && isPriceKey(item.field_name)))
      .map(withoutPrices)
  }
  if (!isPlainObject(value)) {
    return value
  }
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !isPriceKey(key))
      .map(([key, item]) => [key, withoutPrices(item)])
  )
}

// Filtering or sorting on an indexed price would let a guest narrow it down.
export function mentionsIndexedPrice(body: unknown): boolean {
  return body !== undefined && INDEXED_PRICE_IN_TEXT.test(JSON.stringify(body) ?? "")
}
