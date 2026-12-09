import type { B2BCustomer } from "@/types/global"
import type { StoreB2BSettings } from "@waylo-commerce/types"

export type CatalogAccess = {
  signInToView: boolean
  showPrices: boolean
  canOrder: boolean
}

export const FULL_CATALOG_ACCESS: CatalogAccess = {
  signInToView: false,
  showPrices: true,
  canOrder: true,
}

// Mirrors the backend gate: only an active employee of an active company
// counts as signed in. `employee` is only set for an active membership.
export const isApprovedBuyer = (customer: B2BCustomer | null): boolean =>
  customer?.employee?.company.status === "active"

export const catalogAccess = (
  settings: StoreB2BSettings,
  signedIn: boolean
): CatalogAccess => {
  const visibility = settings["catalog.visibility"]
  const gated = !signedIn && visibility !== "public"

  return {
    signInToView: !signedIn && visibility === "login_to_view",
    showPrices: !gated,
    canOrder: settings["catalog.mode"] === "commerce" && !gated,
  }
}
