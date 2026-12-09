import { conditionsMatch, ruleMatches } from "../conditions"

const order = {
  total: 1250,
  currency_code: "usd",
  email: "buyer@example.com",
  created_at: "2026-11-12T09:00:00.000Z",
  items: [{ product_id: "prod_a" }, { product_id: "prod_b" }],
  shipping_address: { country_code: "us" },
}

describe("conditions", () => {
  it("compares numbers numerically, even when the value is text", () => {
    expect(ruleMatches(order, { field: "total", operator: "gt", value: "999" })).toBe(true)
    expect(ruleMatches(order, { field: "total", operator: "lte", value: 1000 })).toBe(false)
    expect(ruleMatches(order, { field: "total", operator: "eq", value: "1250" })).toBe(true)
  })

  it("compares text case-insensitively and dates in order", () => {
    expect(ruleMatches(order, { field: "currency_code", operator: "eq", value: "USD" })).toBe(true)
    expect(ruleMatches(order, { field: "email", operator: "contains", value: "@EXAMPLE" })).toBe(true)
    expect(ruleMatches(order, { field: "created_at", operator: "gt", value: "2026-01-01" })).toBe(true)
    expect(ruleMatches(order, { field: "shipping_address.country_code", operator: "in", value: ["gb", "us"] })).toBe(true)
  })

  it("matches list fields on any entry, and neq only when none equals", () => {
    expect(ruleMatches(order, { field: "items.product_id", operator: "eq", value: "prod_b" })).toBe(true)
    expect(ruleMatches(order, { field: "items.product_id", operator: "neq", value: "prod_b" })).toBe(false)
    expect(ruleMatches(order, { field: "items.product_id", operator: "neq", value: "prod_c" })).toBe(true)
  })

  it("treats missing fields as no match, except exists and neq", () => {
    expect(ruleMatches(order, { field: "missing", operator: "eq", value: "x" })).toBe(false)
    expect(ruleMatches(order, { field: "missing", operator: "exists" })).toBe(false)
    expect(ruleMatches(order, { field: "email", operator: "exists" })).toBe(true)
    expect(ruleMatches(order, { field: "total", operator: "contains", value: "" })).toBe(false)
  })

  it("combines rules with all or any, and no rules always match", () => {
    const big = { field: "total", operator: "gt" as const, value: 1000 }
    const eur = { field: "currency_code", operator: "eq" as const, value: "eur" }
    expect(conditionsMatch(order, { match: "all", rules: [big, eur] })).toBe(false)
    expect(conditionsMatch(order, { match: "any", rules: [big, eur] })).toBe(true)
    expect(conditionsMatch(order, null)).toBe(true)
    expect(conditionsMatch(order, { match: "all", rules: [] })).toBe(true)
  })
})
