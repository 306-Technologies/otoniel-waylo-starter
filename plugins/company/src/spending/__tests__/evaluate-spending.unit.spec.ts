import {
  evaluateSpending,
  remainingSpend,
  resolveSpendingSettings,
  type SpendingCheck,
} from "../evaluate-spending"

const check = (overrides: Partial<SpendingCheck>) =>
  evaluateSpending({
    limit: 100,
    spent: 40,
    cart_total: 60,
    has_limit_in_other_currency: false,
    require_limit_currency_match: false,
    ...overrides,
  })

describe("evaluateSpending", () => {
  it("allows a cart that lands exactly on the limit", () => {
    expect(check({})).toBeNull()
  })

  it("refuses a cart that goes over, without float drift", () => {
    expect(check({ cart_total: 60.01 })).toBe("spending_limit_exceeded")
    expect(check({ limit: 0.3, spent: 0.1, cart_total: 0.2 })).toBeNull()
  })

  it("passes a currency with no limit unless a match is required", () => {
    expect(check({ limit: null, has_limit_in_other_currency: true })).toBeNull()
    expect(
      check({
        limit: null,
        has_limit_in_other_currency: true,
        require_limit_currency_match: true,
      })
    ).toBe("spending_limit_currency_mismatch")
    expect(
      check({ limit: null, require_limit_currency_match: true })
    ).toBeNull()
  })
})

describe("remainingSpend", () => {
  it("never goes below zero and is null without a limit", () => {
    expect(remainingSpend(100, 40.5)).toBe(59.5)
    expect(remainingSpend(100, 140)).toBe(0)
    expect(remainingSpend(null, 140)).toBeNull()
  })
})

describe("resolveSpendingSettings", () => {
  it("applies company overrides over the tenant settings", () => {
    expect(
      resolveSpendingSettings(
        {
          "spending.default_period": "monthly",
          "spending.week_starts_on": "monday",
          "spending.timezone": "America/New_York",
          "spending.over_limit_action": "require_approval",
          "spending.require_limit_currency_match": false,
        },
        { "spending.over_limit_action": "block" }
      )
    ).toEqual({
      default_period: "monthly",
      week_starts_on: "monday",
      timezone: "America/New_York",
      over_limit_action: "block",
      require_limit_currency_match: false,
    })
  })
})
