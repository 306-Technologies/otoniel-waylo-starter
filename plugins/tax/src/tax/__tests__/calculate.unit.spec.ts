import { MathBN } from "@medusajs/framework/utils"
import { calculateRuleTaxLines, effectiveRate, ruleApplies, volumeTierFor } from "../calculate"
import type { ProductTargets, TaxableLine, TaxRuleInput } from "../types"

const rule = (overrides: Partial<TaxRuleInput>): TaxRuleInput => ({
  id: "taxrule_1",
  name: "Tax",
  code: "TAX",
  method: "percentage",
  rate: null,
  amount: null,
  currency_code: null,
  volume_tiers: null,
  measure: null,
  measure_quantity: null,
  applies_to: null,
  priority: 0,
  ...overrides,
})

const line = (overrides: Partial<TaxableLine> = {}): TaxableLine => ({
  id: "item_1",
  product_id: "prod_1",
  product_type_id: null,
  quantity: 1,
  unit_price: 10,
  currency_code: "usd",
  ...overrides,
})

// What a cart does with the line: the rate is stored as a Postgres `real`
// (single precision), then tax = subtotal × rate ÷ 100, unrounded.
const cartTax = (item: TaxableLine, rate: number) =>
  MathBN.div(MathBN.mult(MathBN.mult(item.unit_price, item.quantity), Math.fround(rate)), 100)

const cents = (value: ReturnType<typeof cartTax>) => Number(value.toFixed(2))

const taxOn = (item: TaxableLine, rules: TaxRuleInput[], products = new Map<string, ProductTargets>()) =>
  calculateRuleTaxLines([item], rules, products).map((taxLine) => ({
    ...taxLine,
    amount: cents(cartTax(item, taxLine.rate)),
  }))

describe("tax rule methods", () => {
  it("applies a percentage as is", () => {
    const item = line({ quantity: 2, unit_price: 19.99 })
    const [taxLine] = taxOn(item, [rule({ rate: 8.875 })])
    expect(taxLine.rate).toBe(8.875)
    expect(taxLine.amount).toBe(3.55)
  })

  it("turns a flat amount per line into the rate that gives it", () => {
    const item = line({ quantity: 3, unit_price: 1 })
    const [taxLine] = taxOn(item, [rule({ method: "flat", amount: 1, currency_code: "usd" })])
    expect(taxLine.rate).toBeCloseTo(33.333333333333, 10)
    expect(taxLine.amount).toBe(1)
  })

  it("charges a per-unit amount for every unit", () => {
    const item = line({ quantity: 7, unit_price: 3.1 })
    const [taxLine] = taxOn(item, [rule({ method: "per_unit", amount: 0.25, currency_code: "usd" })])
    expect(taxLine.amount).toBe(1.75)
  })

  it("prices every unit at the volume tier the line reaches", () => {
    const tiers = [
      { min_quantity: 1, amount: 0.5 },
      { min_quantity: 10, amount: 0.4 },
      { min_quantity: 50, amount: 0.3 },
    ]
    const volume = rule({ method: "volume", volume_tiers: tiers, currency_code: "usd" })
    expect(taxOn(line({ quantity: 9, unit_price: 5 }), [volume])[0].amount).toBe(4.5)
    expect(taxOn(line({ quantity: 12, unit_price: 5 }), [volume])[0].amount).toBe(4.8)
    expect(taxOn(line({ quantity: 50, unit_price: 5 }), [volume])[0].amount).toBe(15)
    expect(volumeTierFor([{ min_quantity: 5, amount: 1 }], 4)).toBeUndefined()
    expect(taxOn(line({ quantity: 4 }), [rule({ ...volume, volume_tiers: [{ min_quantity: 5, amount: 1 }] })])).toEqual([])
  })

  it("skips an amount in another currency, and amounts on a free line", () => {
    expect(taxOn(line({ currency_code: "eur" }), [rule({ method: "flat", amount: 1, currency_code: "usd" })])).toEqual([])
    expect(taxOn(line({ unit_price: 0 }), [rule({ method: "per_unit", amount: 1, currency_code: "usd" })])).toEqual([])
    expect(effectiveRate(rule({ method: "flat", amount: 1, currency_code: "USD" }), line())).toBe(10)
  })
})

describe("per-measure rules", () => {
  const perWeight = rule({ method: "per_measure", measure: "weight", measure_quantity: 100, amount: 5, currency_code: "usd" })
  const perVolume = rule({ method: "per_measure", measure: "volume", measure_quantity: 100, amount: 0.2, currency_code: "usd" })
  const weighed = (net_weight: number | null, overrides: Partial<TaxableLine> = {}) =>
    line({ unit_price: 40, net_content: { net_weight, net_volume: null }, ...overrides })

  it("charges by net weight: $5 per 100 g on a 200 g variant", () => {
    expect(taxOn(weighed(200), [perWeight])[0].amount).toBe(10)
    expect(taxOn(weighed(200, { quantity: 10 }), [perWeight])[0].amount).toBe(100)
  })

  it("charges by net volume the same way", () => {
    const item = line({ quantity: 6, unit_price: 3, net_content: { net_weight: null, net_volume: 500 } })
    expect(taxOn(item, [perVolume])[0].amount).toBe(6)
  })

  it("never taxes a variant without the rule's measure", () => {
    expect(taxOn(line(), [perWeight])).toEqual([])
    expect(taxOn(line({ net_content: { net_weight: null, net_volume: 750 } }), [perWeight])).toEqual([])
    expect(taxOn(weighed(250), [perVolume])).toEqual([])
    expect(taxOn(weighed(0), [perWeight])).toEqual([])
    expect(taxOn(weighed(200), [rule({ ...perWeight, measure_quantity: null })])).toEqual([])
  })

  it("skips another currency", () => {
    expect(taxOn(weighed(200, { currency_code: "eur" }), [perWeight])).toEqual([])
  })

  it("rounds the amount half up to the currency's minor unit", () => {
    const item = line({ quantity: 3, unit_price: 2.49, net_content: { net_weight: null, net_volume: 333 } })
    expect(taxOn(item, [perVolume])[0].amount).toBe(2)
    expect(taxOn(weighed(33.3, { quantity: 1, unit_price: 9.99 }), [perWeight])[0].amount).toBe(1.67)
    expect(taxOn(weighed(12345.6, { quantity: 40, unit_price: 999.99 }), [perWeight])[0].amount).toBe(24691.2)

    const dinars = weighed(33.33, { unit_price: 9.999, currency_code: "kwd" })
    const [taxLine] = calculateRuleTaxLines([dinars], [rule({ ...perWeight, currency_code: "kwd" })], new Map())
    expect(Number(cartTax(dinars, taxLine.rate).toFixed(3))).toBe(1.667)
  })
})

describe("several taxes on one line", () => {
  it("gives every matching rule its own tax line, lowest priority first", () => {
    const item = line({ quantity: 4, unit_price: 12.49 })
    const lines = taxOn(item, [
      rule({ id: "r3", name: "Excise", method: "per_unit", amount: 0.1, currency_code: "usd", priority: 2 }),
      rule({ id: "r1", name: "State", rate: 6, priority: 0 }),
      rule({ id: "r2", name: "Recycling", method: "flat", amount: 2, currency_code: "usd", priority: 1 }),
    ])
    expect(lines.map((taxLine) => taxLine.name)).toEqual(["State", "Recycling", "Excise"])
    expect(lines.map((taxLine) => taxLine.amount)).toEqual([3, 2, 0.4])
    expect(lines.reduce((sum, taxLine) => sum + taxLine.amount, 0)).toBeCloseTo(5.4, 10)
  })
})

describe("targeting", () => {
  const products = new Map<string, ProductTargets>([
    ["prod_1", { type_id: "ptyp_wine", category_ids: ["pcat_drinks"], tag_ids: ["ptag_import"] }],
  ])
  const item = line({ product_type_id: "ptyp_wine" })

  it("applies a rule to the products it lists", () => {
    expect(ruleApplies(rule({ applies_to: { product_ids: ["prod_1"] } }), item, undefined)).toBe(true)
    expect(ruleApplies(rule({ applies_to: { product_ids: ["prod_2"] } }), item, products.get("prod_1"))).toBe(false)
  })

  it("applies a rule only to the product types, categories or tags it targets", () => {
    expect(ruleApplies(rule({ applies_to: { product_type_ids: ["ptyp_wine"] } }), item, products.get("prod_1"))).toBe(true)
    expect(ruleApplies(rule({ applies_to: { category_ids: ["pcat_drinks"] } }), item, products.get("prod_1"))).toBe(true)
    expect(ruleApplies(rule({ applies_to: { tag_ids: ["ptag_import"] } }), item, products.get("prod_1"))).toBe(true)
    expect(ruleApplies(rule({ applies_to: { product_type_ids: ["ptyp_beer"], tag_ids: ["ptag_local"] } }), item, products.get("prod_1"))).toBe(false)
    expect(ruleApplies(rule({ applies_to: { category_ids: ["pcat_drinks"] } }), item, undefined)).toBe(false)
  })

  it("applies a rule with no targets to every product", () => {
    expect(ruleApplies(rule({ applies_to: {} }), item, undefined)).toBe(true)
    expect(ruleApplies(rule({ applies_to: { tag_ids: [] } }), item, undefined)).toBe(true)
  })

  it("leaves lines a rule doesn't target untaxed by it", () => {
    const lines = taxOn(line({ product_type_id: "ptyp_beer", product_id: "prod_2" }), [
      rule({ id: "wine", name: "Wine duty", rate: 10, applies_to: { product_type_ids: ["ptyp_wine"] } }),
      rule({ id: "all", name: "Sales", rate: 5 }),
    ], products)
    expect(lines.map((taxLine) => taxLine.name)).toEqual(["Sales"])
  })
})

describe("rounding through the cart's single-precision rate", () => {
  // Exact to the cent for any tax on one line up to 50,000 in a two-decimal
  // currency: single precision keeps about 7 significant digits.
  it.each([0.01, 0.07, 0.99, 1, 3.33, 12.5, 99.99, 1234.56, 9999.99, 49999.99])(
    "keeps a flat %p exact on awkward subtotals",
    (amount) => {
      for (const [quantity, unitPrice] of [
        [1, 0.03],
        [3, 1],
        [7, 0.13],
        [13, 7.77],
        [1, 99999.99],
        [997, 3.33],
      ] as const) {
        const item = line({ quantity, unit_price: unitPrice })
        const [taxLine] = taxOn(item, [rule({ method: "flat", amount, currency_code: "usd" })])
        expect(taxLine.amount).toBe(amount)
      }
    }
  )
})
