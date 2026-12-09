import { type GraphQuery, loadNetContent, toRule } from "../load-rules"

const row = (overrides: Record<string, unknown>) => ({
  id: "taxrule_1",
  name: "Tax",
  code: "TAX",
  method: "flat",
  rate: null,
  amount: "2.5",
  currency_code: "usd",
  volume_tiers: null,
  applies_to: null,
  priority: 3,
  ...overrides,
})

describe("toRule", () => {
  it("reads numeric strings and numbers for rate and amount", () => {
    expect(toRule(row({})).amount).toBe(2.5)
    expect(toRule(row({ method: "percentage", rate: 7.25, amount: null })).rate).toBe(7.25)
  })

  it("reads volume tiers and targets", () => {
    const rule = toRule(
      row({
        method: "volume",
        amount: null,
        volume_tiers: { tiers: [{ min_quantity: 10, amount: "1.5" }, { min_quantity: "x", amount: 1 }] },
        applies_to: { tag_ids: ["ptag_1", 2] },
      })
    )
    expect(rule.volume_tiers).toEqual([{ min_quantity: 10, amount: 1.5 }])
    expect(rule.applies_to).toEqual({ product_type_ids: undefined, category_ids: undefined, tag_ids: ["ptag_1"] })
  })

  it("reads a per-measure rule and product targets", () => {
    const rule = toRule(
      row({ method: "per_measure", measure: "volume", measure_quantity: 100, applies_to: { product_ids: ["prod_1"] } })
    )
    expect(rule).toMatchObject({ measure: "volume", measure_quantity: 100, applies_to: { product_ids: ["prod_1"] } })
    expect(toRule(row({ measure: "length" })).measure).toBeNull()
  })

  it("defaults a missing priority and currency", () => {
    const rule = toRule(row({ priority: undefined, currency_code: undefined }))
    expect(rule.priority).toBe(0)
    expect(rule.currency_code).toBeNull()
  })

  it("throws on a row it can't read rather than skipping the tax", () => {
    expect(() => toRule(row({ method: "bogus" }))).toThrow("tax rule row")
    expect(() => toRule(row({ id: undefined }))).toThrow("tax rule row")
    expect(() => toRule(null)).toThrow("tax rule row")
  })
})

type GraphCall = { entity: string; filters: Record<string, unknown> }

const fakeQuery = (tables: Record<string, unknown[]>) => {
  const calls: GraphCall[] = []
  const graph = async (call: GraphCall) => {
    calls.push(call)
    return { data: tables[call.entity] ?? [] }
  }
  const query: GraphQuery = { graph }
  return { query, calls }
}

describe("loadNetContent", () => {
  it("reads each line's variant from cart and order line items", async () => {
    const { query } = fakeQuery({
      line_items: [{ id: "cali_1", variant_id: "variant_a" }],
      order_line_item: [{ id: "ordli_1", variant_id: "variant_b" }, { id: "ordli_2", variant_id: "variant_c" }],
      variant_measure: [
        { variant_id: "variant_a", net_weight: "200", net_volume: null },
        { variant_id: "variant_b", net_weight: null, net_volume: 330 },
        { variant_id: "variant_c", net_weight: 0, net_volume: -5 },
      ],
    })
    const contents = await loadNetContent(query, ["cali_1", "ordli_1", "ordli_2", "cali_9"])
    expect(contents.get("cali_1")).toEqual({ net_weight: 200, net_volume: null })
    expect(contents.get("ordli_1")).toEqual({ net_weight: null, net_volume: 330 })
    expect(contents.get("ordli_2")).toEqual({ net_weight: null, net_volume: null })
    expect(contents.has("cali_9")).toBe(false)
  })

  it("reads storefront price items as variants, so their price includes the tax", async () => {
    const { query, calls } = fakeQuery({
      variant_measure: [{ variant_id: "variant_a", net_weight: 200, net_volume: null }],
    })
    const contents = await loadNetContent(query, ["variant_a", "variant_b"])
    expect(contents.get("variant_a")).toEqual({ net_weight: 200, net_volume: null })
    expect(contents.has("variant_b")).toBe(false)
    expect(calls.map((call) => call.entity)).toEqual(["variant_measure"])
  })

  it("only queries the line item tables the ids belong to", async () => {
    const empty = fakeQuery({})
    expect((await loadNetContent(empty.query, [])).size).toBe(0)
    expect((await loadNetContent(empty.query, ["custom_1"])).size).toBe(0)
    expect(empty.calls).toEqual([])
    await loadNetContent(empty.query, ["cali_1"])
    expect(empty.calls.map((call) => call.entity)).toEqual(["line_items"])
  })
})
