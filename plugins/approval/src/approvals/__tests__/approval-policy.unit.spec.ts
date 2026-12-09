import {
  approvalReasons,
  resolveApprovalSettings,
  type ApprovalPolicyInput,
} from "../approval-policy"

const settings = {
  enabled: true,
  threshold_amount: { eur: 500 },
  required_approvals: 1,
  request_ttl_hours: 72,
  allow_self_approval: false,
}

const reasons = (overrides: Partial<ApprovalPolicyInput>) =>
  approvalReasons({
    settings,
    cart_total: 100,
    currency_code: "eur",
    spending_limit_exceeded: false,
    over_limit_action: "require_approval",
    ...overrides,
  })

describe("approvalReasons", () => {
  it("needs approval from the threshold up, in the cart's currency", () => {
    expect(reasons({ cart_total: 499.99 })).toEqual([])
    expect(reasons({ cart_total: 500 })).toEqual(["threshold"])
    expect(reasons({ cart_total: 500, currency_code: "EUR" })).toEqual(["threshold"])
  })

  it("needs approval for every cart in a currency without a threshold", () => {
    expect(reasons({ currency_code: "usd", cart_total: 1 })).toEqual(["threshold"])
  })

  it("ignores thresholds while approvals are off", () => {
    expect(
      reasons({ settings: { ...settings, enabled: false }, cart_total: 9999 })
    ).toEqual([])
  })

  it("sends spending limit breaches to approval only when set to", () => {
    const off = { ...settings, enabled: false }

    expect(
      reasons({ settings: off, spending_limit_exceeded: true })
    ).toEqual(["spending_limit"])
    expect(
      reasons({
        settings: off,
        spending_limit_exceeded: true,
        over_limit_action: "block",
      })
    ).toEqual([])
    expect(
      reasons({ cart_total: 600, spending_limit_exceeded: true })
    ).toEqual(["threshold", "spending_limit"])
  })
})

describe("resolveApprovalSettings", () => {
  it("applies company overrides over the tenant settings", () => {
    expect(
      resolveApprovalSettings(
        {
          "approval.enabled": false,
          "approval.threshold_amount": {},
          "approval.required_approvals": 1,
          "approval.request_ttl_hours": 72,
          "approval.allow_self_approval": false,
        },
        { "approval.enabled": true, "approval.required_approvals": 2 }
      )
    ).toEqual({
      enabled: true,
      threshold_amount: {},
      required_approvals: 2,
      request_ttl_hours: 72,
      allow_self_approval: false,
    })
  })
})
