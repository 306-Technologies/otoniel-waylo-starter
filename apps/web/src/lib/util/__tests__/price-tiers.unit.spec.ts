import { describe, expect, it } from "vitest"

import { groupByTiers, tierFor, tierRange, unitAmountAt } from "../price-tiers"

const tier = (
  min_quantity: number,
  max_quantity: number | null,
  amount: number
) => ({
  variant_id: "variant_1",
  currency_code: "eur",
  min_quantity,
  max_quantity,
  amount,
})

const tiers = [tier(1, 9, 10), tier(10, 49, 8.5), tier(50, null, 7.25)]

describe("tierFor", () => {
  it("finds the range a quantity falls in", () => {
    expect(tierFor(tiers, 1)).toBe(tiers[0])
    expect(tierFor(tiers, 9)).toBe(tiers[0])
    expect(tierFor(tiers, 10)).toBe(tiers[1])
    expect(tierFor(tiers, 49)).toBe(tiers[1])
    expect(tierFor(tiers, 500)).toBe(tiers[2])
  })

  it("is null for no quantity, no tiers, or a gap", () => {
    expect(tierFor(tiers, 0)).toBeNull()
    expect(tierFor(undefined, 5)).toBeNull()
    expect(tierFor([tier(10, 20, 8)], 5)).toBeNull()
  })
})

describe("unitAmountAt", () => {
  it("uses the tier's price, else the base price", () => {
    expect(unitAmountAt(10, tiers, 12)).toBe(8.5)
    expect(unitAmountAt(10, tiers, 0)).toBe(10)
    expect(unitAmountAt(10, undefined, 100)).toBe(10)
    expect(unitAmountAt(null, [tier(10, null, 8)], 3)).toBeNull()
  })
})

describe("tierRange", () => {
  it("names a range, a single quantity and an open end", () => {
    expect(tierRange(tier(10, 49, 1))).toBe("10–49")
    expect(tierRange(tier(5, 5, 1))).toBe("5")
    expect(tierRange(tier(50, null, 1))).toBe("50+")
  })
})

describe("groupByTiers", () => {
  it("groups variants priced alike and skips variants without tiers", () => {
    const other = [tier(1, 4, 12), tier(5, null, 11)]
    const groups = groupByTiers([
      { id: "a", price_tiers: tiers },
      { id: "b", price_tiers: tiers.map((t) => ({ ...t, variant_id: "b" })) },
      { id: "c", price_tiers: other },
      { id: "d" },
      { id: "e", price_tiers: [tier(1, null, 3)] },
    ])
    expect(groups.map((group) => group.variants.map(({ id }) => id))).toEqual([
      ["a", "b"],
      ["c"],
    ])
    expect(groups[1].tiers).toBe(other)
  })
})
