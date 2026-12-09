import { AdminCreateTaxRuleSchema } from "../tax-rules"
import { AdminUpsertVariantMeasureSchema } from "../variant-measures"

describe("variant net content", () => {
  it("takes a weight, a volume or both, and refuses neither", () => {
    expect(AdminUpsertVariantMeasureSchema.safeParse({ net_weight: 200 }).success).toBe(true)
    expect(AdminUpsertVariantMeasureSchema.safeParse({ net_volume: 330, net_weight: null }).success).toBe(true)
    expect(AdminUpsertVariantMeasureSchema.safeParse({ net_weight: 200, net_volume: 330 }).success).toBe(true)
    expect(AdminUpsertVariantMeasureSchema.safeParse({}).success).toBe(false)
    expect(AdminUpsertVariantMeasureSchema.safeParse({ net_weight: null, net_volume: null }).success).toBe(false)
    expect(AdminUpsertVariantMeasureSchema.safeParse({ net_weight: 0 }).success).toBe(false)
  })
})

describe("per-measure tax rules", () => {
  const rule = {
    tax_region_id: "txreg_1",
    name: "Coffee levy",
    code: "LEVY",
    method: "per_measure",
    amount: 5,
    currency_code: "USD",
    measure: "weight",
    measure_quantity: 100,
  }

  it("needs an amount, a currency, a measure and a quantity", () => {
    expect(AdminCreateTaxRuleSchema.safeParse(rule).success).toBe(true)
    for (const field of ["amount", "currency_code", "measure", "measure_quantity"] as const) {
      const { [field]: _omitted, ...rest } = rule
      expect(AdminCreateTaxRuleSchema.safeParse(rest).success).toBe(false)
    }
  })

  it("refuses measure fields on other methods", () => {
    const flat = { ...rule, method: "flat" }
    expect(AdminCreateTaxRuleSchema.safeParse(flat).success).toBe(false)
    const { measure: _measure, measure_quantity: _quantity, ...plain } = flat
    expect(AdminCreateTaxRuleSchema.safeParse(plain).success).toBe(true)
  })

  it("targets products by id, and only per-measure rules do", () => {
    expect(AdminCreateTaxRuleSchema.safeParse({ ...rule, applies_to: { product_ids: ["prod_1"] } }).success).toBe(true)
    const flat = { tax_region_id: "txreg_1", name: "Fee", code: "FEE", method: "flat", amount: 1, currency_code: "usd" }
    expect(AdminCreateTaxRuleSchema.safeParse({ ...flat, applies_to: { product_ids: ["prod_1"] } }).success).toBe(false)
    expect(AdminCreateTaxRuleSchema.safeParse({ ...flat, applies_to: { product_ids: [] } }).success).toBe(true)
  })
})
