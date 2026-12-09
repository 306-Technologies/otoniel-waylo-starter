import { effectiveRules, findViolation, quantitiesAfter, violationMessage } from "../quantities"

const lines = [
  { id: "line_a", variant_id: "variant_a", quantity: 12 },
  { id: "line_b", variant_id: "variant_b", quantity: 3 },
  { id: "line_a2", variant_id: "variant_a", quantity: 12 },
  { id: "line_custom", variant_id: null, quantity: 1 },
]

describe("quantitiesAfter", () => {
  it("adds to the variant's total across its lines and only checks added variants", () => {
    const result = quantitiesAfter(lines, {
      action: "add",
      items: [{ variant_id: "variant_a", quantity: 5 }, { quantity: 2 }],
    })
    expect([...result]).toEqual([["variant_a", 29]])
  })

  it("counts a variant added for the first time", () => {
    const result = quantitiesAfter([], { action: "add", items: [{ variant_id: "variant_c", quantity: 4 }] })
    expect([...result]).toEqual([["variant_c", 4]])
  })

  it("replaces the updated line's quantity and keeps the variant's other lines", () => {
    const result = quantitiesAfter(lines, { action: "update", item_id: "line_a2", quantity: 1 })
    expect([...result]).toEqual([["variant_a", 13]])
  })

  it("checks nothing when a line is removed or the update has no quantity", () => {
    expect(quantitiesAfter(lines, { action: "update", item_id: "line_a", quantity: 0 }).size).toBe(0)
    expect(quantitiesAfter(lines, { action: "update", item_id: "line_a" }).size).toBe(0)
    expect(quantitiesAfter(lines, { action: "update", item_id: "line_custom", quantity: 3 }).size).toBe(0)
  })

  it("checks every variant at checkout", () => {
    const result = quantitiesAfter(lines, { action: "complete" })
    expect([...result]).toEqual([
      ["variant_a", 24],
      ["variant_b", 3],
    ])
  })
})

describe("findViolation", () => {
  const rule = { sold_by: "case" as const, min_quantity: 24, increment: 12 }

  it("accepts the minimum and whole increments above it", () => {
    expect(findViolation(rule, 24)).toBeNull()
    expect(findViolation(rule, 36)).toBeNull()
  })

  it("refuses less than the minimum before checking the increment", () => {
    expect(findViolation(rule, 12)).toBe("quantity_below_minimum")
    expect(findViolation(rule, 5)).toBe("quantity_below_minimum")
  })

  it("refuses quantities off the increment", () => {
    expect(findViolation(rule, 30)).toBe("quantity_not_in_increment")
  })

  it("lets a variant with the default rule take any quantity", () => {
    expect(findViolation({ sold_by: "unit", min_quantity: 1, increment: 1 }, 7)).toBeNull()
  })
})

describe("violationMessage", () => {
  it("names cases for a variant sold by the case", () => {
    const rule = { sold_by: "case" as const, min_quantity: 24, increment: 12 }
    expect(violationMessage("quantity_below_minimum", rule, "Shop towel", 12)).toBe(
      "Shop towel has a minimum order of 24 units (2 cases of 12). This cart would have 12 units."
    )
    expect(violationMessage("quantity_not_in_increment", rule, "Shop towel", 30)).toBe(
      "Shop towel is sold in cases of 12, so order a multiple of 12. This cart would have 30 units."
    )
  })

  it("names units for a variant sold by the unit", () => {
    const rule = { sold_by: "unit" as const, min_quantity: 10, increment: 5 }
    expect(violationMessage("quantity_below_minimum", rule, "Gloves", 1)).toBe(
      "Gloves has a minimum order of 10 units. This cart would have 1 unit."
    )
    expect(violationMessage("quantity_not_in_increment", rule, "Gloves", 12)).toBe(
      "Gloves is sold in multiples of 5. This cart would have 12 units."
    )
  })
})

describe("effectiveRules", () => {
  const variants = [
    { id: "variant_own", product_id: "prod_a" },
    { id: "variant_inherits", product_id: "prod_a" },
    { id: "variant_none", product_id: "prod_b" },
    { id: "variant_orphan", product_id: null },
  ]
  const variantRules = new Map([["variant_own", "own rule"], ["variant_orphan", "orphan rule"]])
  const productRules = new Map([["prod_a", "product rule"]])

  it("prefers the variant's own rule, then its product's, and leaves out variants with neither", () => {
    expect([...effectiveRules(variants, variantRules, productRules)]).toEqual([
      ["variant_own", { rule: "own rule", source: "variant" }],
      ["variant_inherits", { rule: "product rule", source: "product" }],
      ["variant_orphan", { rule: "orphan rule", source: "variant" }],
    ])
  })

  it("applies nothing without rules", () => {
    expect(effectiveRules(variants, new Map(), new Map()).size).toBe(0)
  })
})
