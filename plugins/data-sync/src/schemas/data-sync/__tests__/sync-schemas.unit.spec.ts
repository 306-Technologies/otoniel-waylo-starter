import { SyncPricesSchema } from "../sync-prices.schema"
import { SyncProductsSchema } from "../sync-products.schema"

const product = {
  source_id: "P-1",
  title: "Gloves",
  options: [{ title: "Size", values: ["M", "L"] }],
  variants: [
    { source_id: "V-1", title: "M", options: { Size: "M" } },
    { source_id: "V-2", title: "L", options: { Size: "L" } },
  ],
}

describe("SyncProductsSchema", () => {
  it("accepts a product and fills defaults", () => {
    const body = SyncProductsSchema.parse({ source_system: "erp", items: [product] })
    expect(body.items[0].variants[0]).toMatchObject({ sku: null, manage_inventory: true, allow_backorder: false })
  })

  it("refuses a source_id repeated in one batch", () => {
    expect(SyncProductsSchema.safeParse({ source_system: "erp", items: [product, product] }).success).toBe(false)
  })

  it("refuses a variant option value the product doesn't list", () => {
    const bad = { ...product, variants: [{ source_id: "V-1", title: "S", options: { Size: "S" } }] }
    expect(SyncProductsSchema.safeParse({ source_system: "erp", items: [bad] }).success).toBe(false)
  })

  it("refuses two variants with the same options", () => {
    const bad = { ...product, variants: [product.variants[0], { ...product.variants[0], source_id: "V-3" }] }
    expect(SyncProductsSchema.safeParse({ source_system: "erp", items: [bad] }).success).toBe(false)
  })

  it("refuses several variants without options", () => {
    const bad = { source_id: "P-2", title: "Tape", variants: [{ source_id: "V-1", title: "A" }, { source_id: "V-2", title: "B" }] }
    expect(SyncProductsSchema.safeParse({ source_system: "erp", items: [bad] }).success).toBe(false)
  })

  it("caps products per request and variants across the request", () => {
    const many = (count: number, variants: number) =>
      Array.from({ length: count }, (_, index) => ({
        source_id: `P-${index}`,
        title: "Bolt",
        options: [{ title: "Size", values: Array.from({ length: variants }, (_, v) => `S${v}`) }],
        variants: Array.from({ length: variants }, (_, v) => ({ source_id: `V-${index}-${v}`, title: `S${v}`, options: { Size: `S${v}` } })),
      }))
    expect(SyncProductsSchema.safeParse({ source_system: "erp", items: many(200, 10) }).success).toBe(true)
    expect(SyncProductsSchema.safeParse({ source_system: "erp", items: many(201, 1) }).success).toBe(false)
    expect(SyncProductsSchema.safeParse({ source_system: "erp", items: many(30, 100) }).success).toBe(false)
  })

  it("refuses an invalid source_system", () => {
    expect(SyncProductsSchema.safeParse({ source_system: "My ERP", items: [product] }).success).toBe(false)
  })
})

describe("SyncPricesSchema", () => {
  it("lower-cases currency codes and refuses a repeated currency", () => {
    const body = SyncPricesSchema.parse({ source_system: "erp", items: [{ source_id: "V-1", prices: [{ currency_code: "USD", amount: 9.5 }] }] })
    expect(body.items[0].prices[0].currency_code).toBe("usd")
    const repeated = { source_id: "V-1", prices: [{ currency_code: "usd", amount: 1 }, { currency_code: "USD", amount: 2 }] }
    expect(SyncPricesSchema.safeParse({ source_system: "erp", items: [repeated] }).success).toBe(false)
  })
})
