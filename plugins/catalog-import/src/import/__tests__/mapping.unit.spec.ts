import { mapRows, resolveMapping } from "../mapping"
import { waylo } from "../formats/waylo"

describe("resolveMapping", () => {
  it("uses the format's columns, then names that match ignoring case and spaces", () => {
    const { mapping, missing } = resolveMapping(waylo, ["Handle", "title", "PRICE", "Weight(g)"])

    expect(mapping).toMatchObject({ handle: "Handle", title: "title", price: "PRICE", weight: "Weight(g)", sku: null })
    expect(missing).toEqual([])
  })

  it("lets the merchant's mapping win and reports required fields with no column", () => {
    const { mapping, missing } = resolveMapping(waylo, ["Model", "Name", "Cost"], {
      handle: "Model",
      title: "Name",
    })

    expect(mapping).toMatchObject({ handle: "Model", title: "Name", price: null })
    expect(missing).toEqual(["price"])
  })

  it("refuses unknown fields and columns", () => {
    expect(() => resolveMapping(waylo, ["Handle"], { colour: "Handle" })).toThrow('has no field "colour"')
    expect(() => resolveMapping(waylo, ["Handle"], { title: "Name" })).toThrow('no column named "Name"')
  })

  it("can map a field to no column", () => {
    const { mapping } = resolveMapping(waylo, ["Handle", "Title", "Price", "SKU"], { sku: null })

    expect(mapping.sku).toBeNull()
  })
})

describe("mapRows", () => {
  it("keys each row by field", () => {
    const rows = mapRows(
      { headers: ["Model", "Cost"], rows: [{ row: 2, cells: ["m1", "5"] }] },
      { handle: "Model", price: "Cost", sku: null },
    )

    expect(rows).toEqual([{ row: 2, values: { handle: "m1", price: "5", sku: "" } }])
  })
})

describe("several columns", () => {
  it("joins list fields in order and refuses several columns for a single field", () => {
    const file = {
      headers: ["Title", "Image 1", "Image 2"],
      rows: [{ row: 2, cells: ["A", "https://e.com/1.jpg", "https://e.com/2.jpg"] }],
    }
    const { mapping } = resolveMapping(waylo, file.headers, { images: ["Image 1", "Image 2"] })

    expect(mapRows(file, mapping)[0].values.images).toBe("https://e.com/1.jpg|https://e.com/2.jpg")
    expect(() => resolveMapping(waylo, file.headers, { title: ["Image 1", "Image 2"] })).toThrow("Title takes one column")
  })

  it("falls back to matching by name for a saved mapping whose column is gone", () => {
    const { mapping } = resolveMapping(waylo, ["Handle", "Title", "Price"], { price: "Price (USD)" }, { strict: false })

    expect(mapping.price).toBe("Price")
  })
})
