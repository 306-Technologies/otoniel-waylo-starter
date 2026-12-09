import { SyncProductItemSchema } from "../../schemas/data-sync/sync-products.schema"
import { contentHash } from "../content-hash"
import { pairVariants, planProductSync, productHash } from "../plan-product"
import type { StoredReference } from "../source-references"

const item = SyncProductItemSchema.parse({
  source_id: "P-100",
  title: "Nitrile gloves",
  options: [{ title: "Size", values: ["M", "L"] }],
  variants: [
    { source_id: "V-100-M", title: "M", sku: "GLOVE-M", options: { Size: "M" } },
    { source_id: "V-100-L", title: "L", sku: "GLOVE-L", options: { Size: "L" } },
  ],
})

const ref = (entity_type: StoredReference["entity_type"], source_id: string, entity_id: string, content_hash = "x"): StoredReference => ({
  id: `srcref_${source_id}`,
  entity_type,
  source_system: "erp",
  source_id,
  entity_id,
  content_hash,
})

const defaults = { sales_channel_id: "sc_default", shipping_profile_id: "sp_default" }
const existing = { id: "prod_1", options: [{ title: "Size", values: ["M", "L"] }], variant_ids: ["variant_m", "variant_l"] }
const bothVariants = new Map([
  ["V-100-M", ref("variant", "V-100-M", "variant_m", contentHash(item.variants[0]))],
  ["V-100-L", ref("variant", "V-100-L", "variant_l", contentHash(item.variants[1]))],
])

describe("planProductSync", () => {
  it("creates a draft product with no reference, in the default sales channel and shipping profile", () => {
    const plan = planProductSync({ item, product_ref: undefined, variant_refs: new Map(), existing: null, defaults })
    expect(plan.action).toBe("create")
    expect(plan.create).toMatchObject({
      title: "Nitrile gloves",
      status: "draft",
      sales_channels: [{ id: "sc_default" }],
      shipping_profile_id: "sp_default",
    })
    expect(plan.create?.variants.map(({ sku, prices }) => ({ sku, prices }))).toEqual([
      { sku: "GLOVE-M", prices: [] },
      { sku: "GLOVE-L", prices: [] },
    ])
  })

  it("recreates a product whose referenced record was deleted", () => {
    const plan = planProductSync({ item, product_ref: ref("product", "P-100", "prod_gone"), variant_refs: bothVariants, existing: null, defaults })
    expect(plan.action).toBe("create")
  })

  it("is unchanged when the hash matches and every variant is mapped", () => {
    const plan = planProductSync({
      item,
      product_ref: ref("product", "P-100", "prod_1", productHash(item)),
      variant_refs: bothVariants,
      existing,
      defaults,
    })
    expect(plan.action).toBe("unchanged")
    expect(plan.product_id).toBe("prod_1")
  })

  it("updates in place, keeping mapped variant IDs and adding new variants", () => {
    const plan = planProductSync({
      item: { ...item, title: "Nitrile gloves, blue" },
      product_ref: ref("product", "P-100", "prod_1", productHash(item)),
      variant_refs: new Map([["V-100-M", ref("variant", "V-100-M", "variant_m", contentHash(item.variants[0]))]]),
      existing,
      defaults,
    })
    expect(plan.action).toBe("update")
    expect(plan.update).toMatchObject({ id: "prod_1", title: "Nitrile gloves, blue" })
    expect(plan.variant_updates).toEqual([])
    expect(plan.new_variants).toEqual([expect.objectContaining({ sku: "GLOVE-L", product_id: "prod_1" })])
  })

  it("updates only variants whose content changed, clearing a removed weight", () => {
    const changed = { ...item, variants: [{ ...item.variants[0], weight: null, title: "Medium" }, item.variants[1]] }
    const plan = planProductSync({
      item: changed,
      product_ref: ref("product", "P-100", "prod_1", productHash(item)),
      variant_refs: bothVariants,
      existing,
      defaults,
    })
    expect(plan.variant_updates).toEqual([expect.objectContaining({ id: "variant_m", title: "Medium", weight: null })])
  })

  it("ignores create-only fields when deciding a product is unchanged", () => {
    const plan = planProductSync({
      item: { ...item, sales_channel_ids: ["sc_other"], shipping_profile_id: "sp_other" },
      product_ref: ref("product", "P-100", "prod_1", productHash(item)),
      variant_refs: bothVariants,
      existing,
      defaults,
    })
    expect(plan.action).toBe("unchanged")
  })

  it("treats a variant mapped to another product's variant as new", () => {
    const plan = planProductSync({
      item,
      product_ref: ref("product", "P-100", "prod_1", productHash(item)),
      variant_refs: new Map([...bothVariants, ["V-100-L", ref("variant", "V-100-L", "variant_elsewhere")]]),
      existing,
      defaults,
    })
    expect(plan.action).toBe("update")
    expect(plan.new_variants.map(({ sku }) => sku)).toEqual(["GLOVE-L"])
  })

  it("refuses an option value the existing product doesn't have", () => {
    expect(() =>
      planProductSync({
        item,
        product_ref: ref("product", "P-100", "prod_1"),
        variant_refs: bothVariants,
        existing: { ...existing, options: [{ title: "Size", values: ["M"] }] },
        defaults,
      }),
    ).toThrow("no option value Size: L")
  })

  it("gives a product without options the default option", () => {
    const single = SyncProductItemSchema.parse({ source_id: "P-1", title: "Tape", variants: [{ source_id: "V-1", title: "Tape" }] })
    const plan = planProductSync({ item: single, product_ref: undefined, variant_refs: new Map(), existing: null, defaults })
    expect(plan.create?.options).toEqual([{ title: "Default option", values: ["Default option value"] }])
    expect(plan.create?.variants[0].options).toEqual({ "Default option": "Default option value" })
  })
})

describe("pairVariants", () => {
  it("matches saved variants to source IDs by option values", () => {
    const plan = planProductSync({ item, product_ref: undefined, variant_refs: new Map(), existing: null, defaults })
    const paired = pairVariants(plan, [
      { id: "variant_l", options: { Size: "L" } },
      { id: "variant_m", options: { Size: "M" } },
    ])
    expect(paired.map(({ source_id, id }) => [source_id, id])).toEqual([
      ["V-100-M", "variant_m"],
      ["V-100-L", "variant_l"],
    ])
  })

  it("fails when a variant wasn't saved", () => {
    const plan = planProductSync({ item, product_ref: undefined, variant_refs: new Map(), existing: null, defaults })
    expect(() => pairVariants(plan, [{ id: "variant_m", options: { Size: "M" } }])).toThrow("V-100-L")
  })
})
