import type { CompanyCreditStatus } from "@waylo-commerce/types"

// The waylo-pay invoice provider as the preset registers it.
export const PAY_BY_INVOICE_PROVIDER_ID = "pp_invoice_waylo-pay"

export type CartPaymentSessions = {
  payment_collection?: {
    payment_sessions?: ({ provider_id?: string | null } | null)[] | null
  } | null
}

export function canPayByInvoice(
  credit: { status: CompanyCreditStatus } | null
): boolean {
  return credit?.status === "active"
}

// Medusa's built-in provider. It also leaves the order unpaid, with none of
// the net terms checks, so it's for tests and development only (ADR 0010).
export const SYSTEM_PROVIDER_ID = "pp_system_default"

// Read from the cart checkout is completing, so the check matches the session
// it authorizes.
export function paysWith(cart: CartPaymentSessions, providerId: string): boolean {
  return (cart.payment_collection?.payment_sessions ?? []).some(
    (session) => session?.provider_id === providerId
  )
}

export function paysByInvoice(cart: CartPaymentSessions): boolean {
  return paysWith(cart, PAY_BY_INVOICE_PROVIDER_ID)
}

// Only where it's known to be safe; `medusa start` runs as production.
export function systemProviderAllowed(nodeEnv: string | undefined): boolean {
  return nodeEnv === "development" || nodeEnv === "test"
}
