import { convertFile } from "../convert-file"
import { csv } from "./fixtures"

const HEADERS = ["Handle", "Title", "Description", "Status", "SKU", "Barcode", "Price", "Stock", "Weight (g)",
  "Option 1 Name", "Option 1 Value", "Images", "Categories", "Tags"]

describe("custom CSV", () => {
  it("reads the template", () => {
    const { products } = convertFile(
      "waylo",
      csv(HEADERS, [
        { Handle: "tote", Title: "Tote", Status: "draft", SKU: "T-1", Price: "24.50", Stock: "10",
          "Option 1 Name": "Colour", "Option 1 Value": "Red",
          Images: "https://example.com/a.jpg|https://example.com/b.jpg", Categories: "Bags|Accessories > Bags",
          Tags: "canvas|eco" },
        { Handle: "tote", SKU: "T-2", Price: "24.50", "Option 1 Value": "Blue" },
      ]),
    )

    expect(products).toMatchObject([
      {
        kind: "product",
        rows: [2, 3],
        product: {
          status: "draft",
          options: [{ title: "Colour", values: ["Red", "Blue"] }],
          variants: [
            { sku: "T-1", price: 24.5, stock: 10, manage_inventory: true },
            { sku: "T-2", stock: null, manage_inventory: false },
          ],
          images: ["https://example.com/a.jpg", "https://example.com/b.jpg"],
          categories: [["Bags"], ["Accessories", "Bags"]],
          tags: ["canvas", "eco"],
        },
      },
    ])
  })

  it("imports another platform's export once its columns are mapped", () => {
    const opencart = csv(["Model", "Product Name", "Product Code", "Price (USD)", "Quantity"], [
      { Model: "mug-01", "Product Name": "Mug", "Product Code": "MUG-01", "Price (USD)": "8", Quantity: "3" },
    ])

    expect(convertFile("waylo", opencart).missing).toEqual(["title", "price"])
    expect(
      convertFile("waylo", opencart, {
        handle: "Model",
        title: "Product Name",
        sku: "Product Code",
        price: "Price (USD)",
        stock: "Quantity",
      }).products,
    ).toMatchObject([{ kind: "product", product: { handle: "mug-01", variants: [{ sku: "MUG-01", price: 8, stock: 3 }] } }])
  })

  it("reports bad handles, duplicate options and SKUs used by two products", () => {
    const { products } = convertFile(
      "waylo",
      csv(HEADERS, [
        { Handle: "", Title: "", Price: "1" },
        { Handle: "b", Title: "B", SKU: "X", Price: "1", "Option 1 Name": "Size", "Option 1 Value": "S" },
        { Handle: "b", SKU: "Y", Price: "1", "Option 1 Value": "S" },
        { Handle: "c", Title: "C", SKU: "Z", Price: "1" },
        { Handle: "d", Title: "D", SKU: "Z", Price: "1" },
        { Handle: "e", Title: "E", Price: "1", Status: "live" },
      ]),
    )

    expect(products.map((product) => (product.kind === "product" ? "ok" : product.reason))).toEqual([
      "Can't make a handle from this row: add a Handle column, or a title with letters or digits",
      "Two variants have the same options: S",
      'The SKU "Z" is also used by the product on row 6',
      'The SKU "Z" is also used by the product on row 5',
      'Status must be published or draft: "live"',
    ])
  })

  it("turns handles into slugs and refuses two products with the same handle", () => {
    const { products } = convertFile(
      "waylo",
      csv(["Model", "Name", "Price"], [
        { Model: "Model ABC", Name: "Lamp", Price: "5" },
        { Model: "", Name: "Desk Chair", Price: "90" },
        { Model: "", Name: "Desk Chair", Price: "95" },
        { Model: "abc 1", Name: "Rug", Price: "40" },
        { Model: "ABC-1", Name: "Mat", Price: "20" },
      ]),
      { handle: "Model", title: "Name" },
    )

    expect(products.map((product) => (product.kind === "product" ? product.product.handle : product.reason))).toEqual([
      "model-abc",
      'The handle "desk-chair" is also made by row 4',
      'The handle "desk-chair" is also made by row 3',
      'The handle "abc-1" is also made by row 6',
      'The handle "abc-1" is also made by row 5',
    ])
  })

  it("names at most three other rows for a shared handle", () => {
    const { products } = convertFile(
      "waylo",
      csv(["Title", "Price"], Array.from({ length: 6 }, () => ({ Title: "Brand", Price: "1" }))),
    )

    expect(products[0]).toMatchObject({ reason: 'The handle "brand" is also made by row 3, 4, 5 and 2 more' })
  })

  it("refuses two options with the same name", () => {
    const { products } = convertFile(
      "waylo",
      csv([...HEADERS, "Option 2 Name", "Option 2 Value"], [
        { Handle: "a", Title: "A", Price: "1", "Option 1 Name": "Size", "Option 1 Value": "S", "Option 2 Name": "size", "Option 2 Value": "M" },
      ]),
    )

    expect(products[0]).toMatchObject({ kind: "error", reason: "Two options have the same name" })
  })
})
