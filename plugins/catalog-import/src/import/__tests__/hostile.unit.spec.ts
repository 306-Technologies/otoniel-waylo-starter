import { readCsv } from "../csv"
import { convertFile } from "../convert-file"
import { csv } from "./fixtures"

const fast = <T>(work: () => T): T => {
  const started = Date.now()
  const result = work()
  expect(Date.now() - started).toBeLessThan(10_000)
  return result
}

describe("hostile files", () => {
  it("refuses a Magento product with too many variations or option codes without expanding them", () => {
    const variations = Array.from({ length: 100_000 }, () => "sku=A").join("|")
    const codes = ["sku=A", ...Array.from({ length: 5_000 }, (_, index) => `c${index}=x`)].join(",")
    const result = fast(() =>
      convertFile(
        "magento",
        csv(["sku", "product_type", "name", "price", "configurable_variations"], [
          { sku: "A", product_type: "simple", name: "A", price: "1" },
          { sku: "MANY", product_type: "configurable", name: "Many", price: "1", configurable_variations: variations },
          { sku: "WIDE", product_type: "configurable", name: "Wide", price: "1", configurable_variations: codes },
        ]),
      ),
    )

    expect(result).toMatchObject({
      products: [
        { kind: "error", reason: "The product has more than 1000 variations" },
        { kind: "error", reason: "The product has more than 10 options" },
      ],
    })
  })

  it("refuses a BigCommerce product with too many options or SKU rows", () => {
    const keys = Array.from({ length: 5_000 }, (_, index) => `[A]k${index}=`).join(",")
    const rows: Record<string, string>[] = [
      { "Item Type": "Product", "Product Name": "Wide", Price: "1" },
      { "Item Type": "SKU", "Product Name": keys },
      { "Item Type": "Product", "Product Name": "Long", Price: "1" },
      ...Array.from({ length: 1_500 }, (_, index) => ({ "Item Type": "SKU", "Product Name": `[S]Size=${index}` })),
    ]
    const result = fast(() => convertFile("bigcommerce", csv(["Item Type", "Product Name", "Price"], rows)))

    expect(result).toMatchObject({
      products: [
        { kind: "error", reason: "A SKU row has more than 10 options" },
        { kind: "error", reason: "The product has more than 1000 SKUs" },
      ],
    })
  })

  it("groups many WooCommerce variations without copying them", () => {
    const rows = [
      { ID: "1", Type: "variable", SKU: "p", Name: "P", "Attribute 1 name": "Size" },
      ...Array.from({ length: 50_000 }, (_, index) => ({
        ID: String(index + 2), Type: "variation", SKU: `v${index}`, Parent: "p", "Regular price": "1",
        "Attribute 1 name": "Size", "Attribute 1 value(s)": String(index),
      })),
    ]
    const result = fast(() =>
      convertFile("woocommerce", csv(["ID", "Type", "SKU", "Name", "Parent", "Regular price", "Attribute 1 name", "Attribute 1 value(s)"], rows)),
    )

    expect(result.products[0]).toMatchObject({ kind: "error", reason: "The product has more than 1000 variations" })
  })

  it("refuses a row longer than 1 MB and cuts long headers", () => {
    expect(() => readCsv(Buffer.from(`Handle\n${"x".repeat(1024 * 1024 + 10)}\n`))).toThrow(/isn't valid CSV/)
    expect(readCsv(Buffer.from(`${"(".repeat(300)},Title\na,b\n`)).headers[0]).toHaveLength(256)
  })

  it("refuses Magento variations listed twice or across too many products", () => {
    const repeated = convertFile(
      "magento",
      csv(["sku", "product_type", "name", "price", "configurable_variations"], [
        { sku: "A", product_type: "simple", name: "A", price: "1" },
        { sku: "TWICE", product_type: "configurable", name: "Twice", price: "1", configurable_variations: "sku=A,size=S|sku=A,size=M" },
      ]),
    )
    expect(repeated.products[0]).toMatchObject({ kind: "error", reason: 'The variation "A" is listed twice' })

    const many = Array.from({ length: 999 }, (_, index) => `sku=C${index},size=${index}`).join("|")
    const rows = Array.from({ length: 101 }, (_, index) => ({
      sku: `P${index}`, product_type: "configurable", name: `P${index}`, price: "1", configurable_variations: many,
    }))
    expect(() => fast(() => convertFile("magento", csv(["sku", "product_type", "name", "price", "configurable_variations"], rows)))).toThrow(
      "The file lists more than 100,000 variations",
    )
  })
})
