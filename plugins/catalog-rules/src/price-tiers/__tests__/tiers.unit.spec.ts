import { planTierChanges, priceBreakpoints, tierProblem, tiersFromPoints } from "../tiers"

describe("tierProblem", () => {
  it("accepts ranges that don't overlap, in any order", () => {
    expect(
      tierProblem([
        { min_quantity: 50, max_quantity: null },
        { min_quantity: 10, max_quantity: 49 },
        { min_quantity: 1, max_quantity: 9 },
      ])
    ).toBeNull()
    expect(tierProblem([])).toBeNull()
  })

  it("refuses a range that starts inside another", () => {
    expect(
      tierProblem([
        { min_quantity: 10, max_quantity: 49 },
        { min_quantity: 40, max_quantity: null },
      ])
    ).toEqual({ index: 1, message: "40+ overlaps 10-49" })
  })

  it("refuses a range after an open-ended one", () => {
    expect(
      tierProblem([
        { min_quantity: 100, max_quantity: 200 },
        { min_quantity: 10, max_quantity: null },
      ])
    ).toEqual({ index: 0, message: "100-200 overlaps 10+" })
  })

  it("refuses two ranges sharing a quantity", () => {
    expect(
      tierProblem([
        { min_quantity: 10, max_quantity: 20 },
        { min_quantity: 20, max_quantity: 30 },
      ])?.index
    ).toBe(1)
  })

  it("refuses a maximum below the minimum", () => {
    expect(tierProblem([{ min_quantity: 10, max_quantity: 5 }])).toEqual({
      index: 0,
      message: "The maximum quantity can't be below the minimum quantity",
    })
  })
})

describe("planTierChanges", () => {
  const stored = [
    { id: "price_b", min_quantity: 50, max_quantity: null, amount: 7 },
    { id: "price_a", min_quantity: 10, max_quantity: 49, amount: 8 },
  ]

  it("reuses existing prices in quantity order and creates the rest", () => {
    expect(
      planTierChanges(stored, [
        { min_quantity: 100, max_quantity: null, amount: 6 },
        { min_quantity: 10, max_quantity: 49, amount: 8.5 },
        { min_quantity: 50, max_quantity: 99, amount: 7 },
      ])
    ).toEqual({
      update: [
        { id: "price_a", min_quantity: 10, max_quantity: 49, amount: 8.5 },
        { id: "price_b", min_quantity: 50, max_quantity: 99, amount: 7 },
      ],
      create: [{ min_quantity: 100, max_quantity: null, amount: 6 }],
      delete: [],
    })
  })

  it("deletes the prices no tier needs", () => {
    expect(planTierChanges(stored, [{ min_quantity: 20, max_quantity: null, amount: 7.5 }])).toEqual({
      update: [{ id: "price_a", min_quantity: 20, max_quantity: null, amount: 7.5 }],
      create: [],
      delete: ["price_b"],
    })
    expect(planTierChanges(stored, [])).toEqual({ update: [], create: [], delete: ["price_a", "price_b"] })
  })
})

describe("priceBreakpoints", () => {
  it("starts at 1 and adds each range's start and the quantity after its end", () => {
    expect(
      priceBreakpoints([
        { min_quantity: null, max_quantity: null },
        { min_quantity: 10, max_quantity: 49 },
        { min_quantity: 50, max_quantity: null },
        { min_quantity: 1, max_quantity: 4 },
      ])
    ).toEqual([1, 5, 10, 50])
  })
})

describe("tiersFromPoints", () => {
  it("turns prices at breakpoints into ranges", () => {
    expect(
      tiersFromPoints([
        { quantity: 50, amount: 7 },
        { quantity: 1, amount: 10 },
        { quantity: 10, amount: 8 },
      ])
    ).toEqual([
      { min_quantity: 1, max_quantity: 9, amount: 10 },
      { min_quantity: 10, max_quantity: 49, amount: 8 },
      { min_quantity: 50, max_quantity: null, amount: 7 },
    ])
  })

  it("merges neighbours with the same price", () => {
    expect(
      tiersFromPoints([
        { quantity: 1, amount: 10 },
        { quantity: 5, amount: 10 },
        { quantity: 10, amount: 8 },
        { quantity: 50, amount: 10 },
      ])
    ).toEqual([
      { min_quantity: 1, max_quantity: 9, amount: 10 },
      { min_quantity: 10, max_quantity: 49, amount: 8 },
      { min_quantity: 50, max_quantity: null, amount: 10 },
    ])
  })

  it("ends a range where the variant has no price", () => {
    expect(
      tiersFromPoints([
        { quantity: 1, amount: null },
        { quantity: 10, amount: 8 },
        { quantity: 50, amount: null },
      ])
    ).toEqual([{ min_quantity: 10, max_quantity: 49, amount: 8 }])
  })
})
