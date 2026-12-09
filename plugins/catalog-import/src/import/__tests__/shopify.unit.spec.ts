import { convertFile } from "../convert-file"
import { csv, SHOPIFY_HEADERS, shopifyExport } from "./fixtures"

describe("Shopify export", () => {
  const { products, missing } = convertFile("shopify", shopifyExport())

  it("maps every field from Shopify's own columns", () => {
    expect(missing).toEqual([])
    expect(products.map((product) => product.kind)).toEqual(["product", "skip", "error", "product"])
  })

  it("groups variant and image rows by handle", () => {
    expect(products[0]).toEqual({
      kind: "product",
      rows: [2, 3, 4],
      warnings: [],
      product: {
        handle: "classic-tee",
        title: "Classic Tee",
        description: "Soft cotton, heavy.\n\nSecond line",
        status: "published",
        options: [
          { title: "Size", values: ["S", "M"] },
          { title: "Color", values: ["Black"] },
        ],
        variants: [
          {
            title: "S / Black",
            sku: "TEE-S-BLK",
            barcode: null,
            options: { Size: "S", Color: "Black" },
            price: 24.99,
            sale_price: 19.99,
            stock: 12,
            manage_inventory: true,
            allow_backorder: false,
            weight: 180,
          },
          {
            title: "M / Black",
            sku: "TEE-M-BLK",
            barcode: null,
            options: { Size: "M", Color: "Black" },
            price: 21.99,
            sale_price: null,
            stock: 0,
            manage_inventory: true,
            allow_backorder: true,
            weight: 190,
          },
        ],
        images: [
          "https://cdn.example.com/tee-1.jpg",
          "https://cdn.example.com/tee-2.jpg",
          "https://cdn.example.com/tee-3.jpg",
          "https://cdn.example.com/tee-m.jpg",
        ],
        categories: [["Apparel & Accessories", "Clothing", "Shirts & Tops"]],
        tags: ["cotton", "summer"],
      },
    })
  })

  it("skips gift cards and reports unreadable prices", () => {
    expect(products[1]).toMatchObject({ kind: "skip", rows: [5], reason: "Gift cards aren't imported" })
    expect(products[2]).toMatchObject({ kind: "error", handle: "mug", reason: 'Price is not a number: "twelve"' })
  })

  it("drops Shopify's placeholder option on single-variant products", () => {
    expect(products[3]).toMatchObject({
      kind: "product",
      product: { status: "draft", options: [], variants: [{ title: "Poster", options: {}, price: 9 }] },
    })
  })

  it("keeps handles as written, so similar ones stay separate and a path is refused", () => {
    const file = csv(SHOPIFY_HEADERS, [
      { Handle: "tee-1", Title: "Tee 1", "Variant Price": "1" },
      { Handle: "tee_1", Title: "Tee 2", "Variant Price": "1" },
      { Handle: "../../tmp/x", Title: "Path", "Variant Price": "1" },
    ])

    expect(convertFile("shopify", file).products).toMatchObject([
      { kind: "product", product: { handle: "tee-1" } },
      { kind: "error", reason: 'The handle "tee_1" can only contain lower-case letters, digits and dashes' },
      { kind: "error", reason: 'The handle "../../tmp/x" can only contain lower-case letters, digits and dashes' },
    ])
  })

  it("asks for a mapping when a required column is missing", () => {
    const renamed = csv(
      SHOPIFY_HEADERS.map((header) => (header === "Variant Price" ? "Price (USD)" : header)),
      [{ Handle: "a", Title: "A", "Price (USD)": "1" }],
    )

    expect(convertFile("shopify", renamed)).toMatchObject({ missing: ["price"], products: [] })
    expect(convertFile("shopify", renamed, { price: "Price (USD)" }).products).toMatchObject([
      { kind: "product", product: { variants: [{ price: 1 }] } },
    ])
  })
})
