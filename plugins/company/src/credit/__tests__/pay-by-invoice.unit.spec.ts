import {
  canPayByInvoice,
  paysByInvoice,
  systemProviderAllowed,
} from "../pay-by-invoice"

describe("canPayByInvoice", () => {
  it("needs active net terms", () => {
    expect(canPayByInvoice({ status: "active" })).toBe(true)
    expect(canPayByInvoice({ status: "on_hold" })).toBe(false)
    expect(canPayByInvoice(null)).toBe(false)
  })
})

describe("paysByInvoice", () => {
  it("finds an invoice session on the cart", () => {
    const cart = (provider_id: string) => ({
      payment_collection: { payment_sessions: [{ provider_id }] },
    })

    expect(paysByInvoice(cart("pp_invoice_waylo-pay"))).toBe(true)
    expect(paysByInvoice(cart("pp_system_default"))).toBe(false)
    expect(paysByInvoice({ payment_collection: null })).toBe(false)
  })
})

describe("systemProviderAllowed", () => {
  it("allows Medusa's test provider only in development and tests", () => {
    expect(systemProviderAllowed("development")).toBe(true)
    expect(systemProviderAllowed("test")).toBe(true)
    expect(systemProviderAllowed("production")).toBe(false)
    expect(systemProviderAllowed("staging")).toBe(false)
    expect(systemProviderAllowed(undefined)).toBe(false)
  })
})
