import { mergeQuickOrderRows, parseQuickOrderCsv } from "../rows"

describe("parseQuickOrderCsv", () => {
  it("skips a header and blank lines and keeps line numbers", () => {
    const parsed = parseQuickOrderCsv("sku,quantity\r\nTOWEL-12,12\n\nMOP-1;3\n", 500)
    expect(parsed).toEqual({
      rows: [
        { row: 2, sku: "TOWEL-12", quantity: 12 },
        { row: 4, sku: "MOP-1", quantity: 3 },
      ],
      errors: [],
    })
  })

  it("reads quoted values and tabs", () => {
    const parsed = parseQuickOrderCsv('"A, B",2\nC\t4', 500)
    expect(parsed.rows).toEqual([
      { row: 1, sku: "A, B", quantity: 2 },
      { row: 2, sku: "C", quantity: 4 },
    ])
  })

  it("reports lines that can't be read after the first", () => {
    const parsed = parseQuickOrderCsv("A,1\nB,lots\nC,1,extra", 500)
    expect(parsed.errors).toEqual([
      { row: 2, sku: "B", quantity: null, reason: "invalid_row" },
      { row: 3, sku: "C", quantity: 1, reason: "invalid_row" },
    ])
  })

  it("refuses a file over the row limit", () => {
    expect(() => parseQuickOrderCsv("A,1\nB,1\nC,1", 2)).toThrow("more than 2 rows")
  })
})

describe("mergeQuickOrderRows", () => {
  it("sums repeated SKUs and reports bad rows", () => {
    const result = mergeQuickOrderRows([
      { row: 1, sku: " A ", quantity: 2 },
      { row: 2, sku: "", quantity: 1 },
      { row: 3, sku: "B", quantity: 1.5 },
      { row: 4, sku: "A", quantity: 3 },
      { row: 5, sku: "C", quantity: 0 },
    ])
    expect(result.merged).toEqual([{ sku: "A", quantity: 5, rows: [1, 4] }])
    expect(result.errors.map(({ row, reason }) => [row, reason])).toEqual([
      [2, "missing_sku"],
      [3, "invalid_quantity"],
      [5, "invalid_quantity"],
    ])
  })
})
