import type { QuoteStatus } from "@waylo-commerce/types"
import {
  assertQuoteAcceptsMessages,
  assertQuoteTransition,
} from "../status-transitions"

const now = new Date("2026-10-25T12:00:00.000Z")
const future = "2026-11-24T12:00:00.000Z"
const past = "2026-10-24T12:00:00.000Z"

const codeOf = (fn: () => void) => {
  try {
    fn()
  } catch (error) {
    return (error as { code?: string }).code
  }
  return undefined
}

describe("assertQuoteTransition", () => {
  it.each<[QuoteStatus, QuoteStatus, string | null]>([
    ["pending_merchant", "pending_customer", null],
    ["pending_merchant", "merchant_rejected", null],
    ["pending_customer", "accepted", future],
    ["pending_customer", "customer_rejected", future],
    ["pending_customer", "merchant_rejected", future],
    ["pending_customer", "pending_merchant", future],
    ["customer_rejected", "pending_merchant", future],
    ["pending_customer", "expired", past],
    ["customer_rejected", "expired", past],
  ])("allows %s to %s", (status, to, expires_at) => {
    expect(() =>
      assertQuoteTransition({ status, expires_at }, to, now)
    ).not.toThrow()
  })

  it.each<[QuoteStatus, QuoteStatus]>([
    ["pending_merchant", "accepted"],
    ["pending_merchant", "customer_rejected"],
    ["pending_merchant", "expired"],
    ["customer_rejected", "accepted"],
    ["customer_rejected", "merchant_rejected"],
    ["accepted", "customer_rejected"],
    ["accepted", "pending_merchant"],
    ["merchant_rejected", "pending_merchant"],
    ["expired", "pending_merchant"],
    ["expired", "accepted"],
  ])("refuses %s to %s with invalid_quote_transition", (status, to) => {
    expect(
      codeOf(() => assertQuoteTransition({ status, expires_at: future }, to, now))
    ).toBe("invalid_quote_transition")
  })

  it("refuses actions on a quote past expires_at with quote_expired", () => {
    expect(
      codeOf(() =>
        assertQuoteTransition(
          { status: "pending_customer", expires_at: past },
          "accepted",
          now
        )
      )
    ).toBe("quote_expired")
  })

  it("refuses to expire a quote before expires_at", () => {
    expect(
      codeOf(() =>
        assertQuoteTransition(
          { status: "pending_customer", expires_at: future },
          "expired",
          now
        )
      )
    ).toBe("invalid_quote_transition")
  })
})

describe("assertQuoteAcceptsMessages", () => {
  it.each<QuoteStatus>(["pending_merchant", "pending_customer", "customer_rejected"])(
    "allows messages while %s",
    (status) => {
      expect(() =>
        assertQuoteAcceptsMessages({ status, expires_at: future }, now)
      ).not.toThrow()
    }
  )

  it.each<QuoteStatus>(["accepted", "merchant_rejected", "expired"])(
    "refuses messages once %s",
    (status) => {
      expect(
        codeOf(() => assertQuoteAcceptsMessages({ status, expires_at: null }, now))
      ).toBe("invalid_quote_transition")
    }
  )

  it("refuses messages past expires_at", () => {
    expect(
      codeOf(() =>
        assertQuoteAcceptsMessages(
          { status: "pending_customer", expires_at: past },
          now
        )
      )
    ).toBe("quote_expired")
  })
})
