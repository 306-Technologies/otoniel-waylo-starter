import { buildPreview, planProduct } from "../plan"
import type { SourceProduct } from "../types"

const product = (overrides: Partial<SourceProduct> = {}): SourceProduct => ({
  handle: "tee",
  title: "Tee",
  description: null,
  status: "published",
  options: [],
  variants: [
    {
      title: "Tee",
      sku: "TEE-1",
      barcode: null,
      options: {},
      price: 10,
      sale_price: null,
      stock: null,
      manage_inventory: false,
      allow_backorder: false,
      weight: null,
    },
  ],
  images: [],
  categories: [],
  tags: [],
  ...overrides,
})

const lookup = (skus: [string, string][] = [], handles: [string, string][] = []) => ({
  productIdBySku: new Map(skus),
  productIdByHandle: new Map(handles),
})

describe("planProduct", () => {
  it("creates a product nothing matches", () => {
    expect(planProduct(product(), lookup())).toEqual({ action: "create", product_id: null, reason: null })
  })

  it("updates the product that has one of its SKUs, whatever its handle", () => {
    expect(planProduct(product(), lookup([["TEE-1", "prod_1"]], [["tee", "prod_2"]]))).toEqual({
      action: "update",
      product_id: "prod_1",
      reason: null,
    })
  })

  it("refuses SKUs that belong to two products", () => {
    const twoVariants = product({
      variants: [product().variants[0], { ...product().variants[0], sku: "TEE-2" }],
    })

    expect(planProduct(twoVariants, lookup([["TEE-1", "prod_1"], ["TEE-2", "prod_2"]])).reason).toBe(
      "The SKUs belong to 2 different products",
    )
  })

  it("matches by handle only without SKUs, and refuses a handle another product uses", () => {
    const noSku = product({ variants: [{ ...product().variants[0], sku: null }] })

    expect(planProduct(noSku, lookup([], [["tee", "prod_2"]]))).toMatchObject({ action: "update", product_id: "prod_2" })
    expect(planProduct(product(), lookup([], [["tee", "prod_2"]]))).toEqual({
      action: "error",
      product_id: null,
      reason: 'Another product already uses the handle "tee"',
    })
  })
})

describe("buildPreview", () => {
  it("counts actions, keeps skipped rows and warns about compare-at prices", () => {
    const preview = buildPreview(
      {
        columns: ["Handle"],
        mapping: { handle: "Handle" },
        missing: [],
        products: [
          { kind: "product", rows: [2], warnings: [], product: product({ variants: [{ ...product().variants[0], sale_price: 12 }] }) },
          { kind: "skip", rows: [3], handle: "card", title: "Card", reason: "Gift cards aren't imported" },
        ],
      },
      lookup(),
    )

    expect(preview.status).toBe("previewed")
    expect(preview.counts).toMatchObject({ total: 2, create: 1, skip: 1 })
    expect(preview.rows[0]).toMatchObject({
      position: 0,
      action: "create",
      price_range: { min: 10, max: 10 },
      warnings: ["On sale: the regular price was imported, not the sale price; set up a price list for the sale"],
    })
    expect(preview.rows[1]).toMatchObject({ action: "skip", reason: "Gift cards aren't imported", data: null })
  })

  it("waits for a mapping when required fields have no column", () => {
    expect(buildPreview({ columns: [], mapping: {}, missing: ["price"], products: [] }, lookup())).toMatchObject({
      status: "mapping",
      missing_fields: ["price"],
      rows: [],
    })
  })
})
