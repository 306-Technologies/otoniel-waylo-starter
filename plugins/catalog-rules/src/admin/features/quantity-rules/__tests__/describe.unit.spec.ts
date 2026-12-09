import { allowedQuantities, productPageHint, refusedExamples, ruleRows, stepHint } from "../describe"

const byCase = { sold_by: "case" as const, increment: 24, min_quantity: 48 }
const byUnit = { sold_by: "unit" as const, increment: 5, min_quantity: 10 }
const any = { sold_by: "unit" as const, increment: 1, min_quantity: 1 }

describe("quantity rule descriptions", () => {
  it("lists the first allowed quantities from the minimum", () => {
    expect(allowedQuantities(byCase, 3)).toEqual([48, 72, 96])
    expect(allowedQuantities(byUnit, 5)).toEqual([10, 15, 20, 25, 30])
  })

  it("gives a refused quantity for each part of the rule", () => {
    expect(refusedExamples(byCase)).toEqual([
      { quantity: 24, reason: "below the 48 minimum" },
      { quantity: 49, reason: "not a full case" },
    ])
    expect(refusedExamples(byUnit)).toEqual([
      { quantity: 5, reason: "below the 10 minimum" },
      { quantity: 11, reason: "not a multiple of 5" },
    ])
    expect(refusedExamples(any)).toEqual([])
  })

  it("reads the minimum in cases and units", () => {
    expect(ruleRows(byCase)).toEqual([
      { label: "Case size", value: "24 units" },
      { label: "Minimum order", value: "2 cases (48 units)" },
    ])
    expect(ruleRows({ ...byUnit, increment: 1 })).toEqual([{ label: "Minimum order", value: "10 units" }])
  })

  it("explains the step size", () => {
    expect(stepHint(byUnit)).toBe("10, 15 and 20 are allowed. 11 is not.")
    expect(stepHint(any)).toBe("Any quantity from the minimum is allowed.")
  })

  it("matches the storefront's product page note", () => {
    expect(productPageHint(byCase)).toBe("Case of 24 · min 48")
    expect(productPageHint(byUnit)).toBe("Multiples of 5 · min 10")
    expect(productPageHint({ ...byUnit, increment: 1 })).toBe("Min 10")
    expect(productPageHint(any)).toBeNull()
  })
})
