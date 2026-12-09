import { describe, expect, it } from "vitest"

import {
  fitQuantity,
  quantityRuleHint,
  quantityRule,
  stepQuantity,
} from "../order-quantity"

const rule = (sold_by: "unit" | "case", min_quantity: number, increment: number) => ({
  id: "variant_1",
  quantity_rule: {
    id: "qtyrule_1",
    variant_id: "variant_1",
    source: "variant" as const,
    sold_by,
    min_quantity,
    increment,
    created_at: "2026-11-30T09:00:00.000Z",
    updated_at: "2026-11-30T09:00:00.000Z",
  },
})

const cases = quantityRule(rule("case", 24, 12))

describe("quantityRule", () => {
  it("allows any quantity from 1 without a rule", () => {
    expect(quantityRule({ id: "variant_1" })).toEqual({ min: 1, step: 1 })
    expect(quantityRule(null)).toEqual({ min: 1, step: 1 })
  })
})

describe("fitQuantity", () => {
  it("rounds up to the minimum and to whole cases", () => {
    expect(fitQuantity(cases, 1)).toBe(24)
    expect(fitQuantity(cases, 25)).toBe(36)
    expect(fitQuantity(cases, 36)).toBe(36)
  })

  it("keeps under the stock limit or gives 0 when the minimum doesn't fit", () => {
    expect(fitQuantity(cases, 50, 40)).toBe(36)
    expect(fitQuantity(cases, 1, 20)).toBe(0)
  })

  it("gives 0 for 0", () => {
    expect(fitQuantity(cases, 0)).toBe(0)
  })
})

describe("stepQuantity", () => {
  it("starts at the minimum and steps by the case", () => {
    expect(stepQuantity(cases, 0, 1)).toBe(24)
    expect(stepQuantity(cases, 24, 1)).toBe(36)
    expect(stepQuantity(cases, 36, -1)).toBe(24)
  })

  it("drops to 0 below the minimum", () => {
    expect(stepQuantity(cases, 24, -1)).toBe(0)
  })

  it("stays put when the next step is over the limit", () => {
    expect(stepQuantity(cases, 24, 1, 30)).toBe(24)
  })

  it("steps by 1 without a rule", () => {
    const any = quantityRule(null)
    expect(stepQuantity(any, 0, 1)).toBe(1)
    expect(stepQuantity(any, 3, -1)).toBe(2)
    expect(stepQuantity(any, 1, -1)).toBe(0)
  })
})

describe("quantityRuleHint", () => {
  it("describes the rule", () => {
    expect(quantityRuleHint(rule("case", 24, 12))).toBe("Case of 12 · min 24")
    expect(quantityRuleHint(rule("case", 12, 12))).toBe("Case of 12")
    expect(quantityRuleHint(rule("unit", 10, 5))).toBe("Multiples of 5 · min 10")
    expect(quantityRuleHint(rule("unit", 10, 1))).toBe("Min 10")
    expect(quantityRuleHint(rule("unit", 1, 1))).toBeNull()
    expect(quantityRuleHint({ id: "variant_1" })).toBeNull()
  })
})
