import { addedBasePrices, pricesToWrite, replacedPrices, type StoredPrice } from "../plan-prices"
import { planStockLevels } from "../plan-stock"

describe("planStockLevels", () => {
  const base = {
    inventory_item_ids: ["iitem_1"],
    existing: [
      { id: "ilev_a", location_id: "sloc_a", stocked_quantity: 10 },
      { id: "ilev_b", location_id: "sloc_b", stocked_quantity: 5 },
    ],
    known_location_ids: ["sloc_a", "sloc_b", "sloc_c"],
  }

  it("creates missing levels, updates changed ones and skips equal ones", () => {
    const plan = planStockLevels({
      ...base,
      levels: [
        { location_id: "sloc_a", stocked_quantity: 10 },
        { location_id: "sloc_b", stocked_quantity: 7 },
        { location_id: "sloc_c", stocked_quantity: 3 },
      ],
    })
    expect(plan.create).toEqual([{ inventory_item_id: "iitem_1", location_id: "sloc_c", stocked_quantity: 3 }])
    expect(plan.update).toEqual([{ id: "ilev_b", inventory_item_id: "iitem_1", location_id: "sloc_b", stocked_quantity: 7 }])
  })

  it("refuses an unknown location", () => {
    expect(() => planStockLevels({ ...base, levels: [{ location_id: "sloc_x", stocked_quantity: 1 }] })).toThrow("sloc_x")
  })

  it("refuses a variant without exactly one inventory item", () => {
    const levels = [{ location_id: "sloc_a", stocked_quantity: 1 }]
    expect(() => planStockLevels({ ...base, inventory_item_ids: [], levels })).toThrow("doesn't manage inventory")
    expect(() => planStockLevels({ ...base, inventory_item_ids: ["a", "b"], levels })).toThrow("several inventory items")
  })
})

describe("base prices", () => {
  const price = (overrides: Partial<StoredPrice>): StoredPrice => ({
    id: "price_1",
    currency_code: "usd",
    amount: 10,
    price_list_id: null,
    min_quantity: null,
    max_quantity: null,
    rules_count: 0,
    ...overrides,
  })
  const stored = [
    price({ id: "price_base" }),
    price({ id: "price_list", price_list_id: "plist_1", amount: 8 }),
    price({ id: "price_region", rules_count: 1 }),
    price({ id: "price_tier", min_quantity: 10, amount: 9 }),
  ]

  it("writes only currencies whose base price differs or is missing", () => {
    expect(pricesToWrite([{ currency_code: "usd", amount: 10 }], stored)).toEqual([])
    expect(
      pricesToWrite(
        [
          { currency_code: "usd", amount: 12 },
          { currency_code: "eur", amount: 11 },
        ],
        stored,
      ),
    ).toEqual([
      { currency_code: "usd", amount: 12 },
      { currency_code: "eur", amount: 11 },
    ])
  })

  it("writes again when a currency has two base prices", () => {
    expect(pricesToWrite([{ currency_code: "usd", amount: 10 }], [...stored, price({ id: "price_dup" })])).toHaveLength(1)
  })

  it("replaces every other base price in a renewed currency, leaving list, rule and tier prices", () => {
    const after = [...stored, price({ id: "price_dup", amount: 11 }), price({ id: "price_new", amount: 12 })]
    expect(replacedPrices(after, new Set(["price_new"]))).toEqual(["price_base", "price_dup"])
  })

  it("counts as added only new base prices in the requested currencies", () => {
    const after = [
      ...stored,
      price({ id: "price_eur", currency_code: "eur", amount: 7 }),
      price({ id: "price_new", amount: 12 }),
      price({ id: "price_new_list", price_list_id: "plist_2", amount: 6 }),
      price({ id: "price_new_gbp", currency_code: "gbp", amount: 5 }),
    ]
    const before = new Set([...stored.map(({ id }) => id), "price_eur"])
    expect(addedBasePrices(after, before, ["usd"])).toEqual(["price_new"])
  })

  it("replaces nothing in a currency that got no new base price", () => {
    expect(replacedPrices(stored, new Set())).toEqual([])
  })
})
