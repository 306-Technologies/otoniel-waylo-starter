import { MAX_COLUMNS, MAX_ROWS, readCsv } from "../csv"

const bytes = (text: string) => Buffer.from(text, "utf8")

describe("readCsv", () => {
  it("strips a BOM and numbers rows as a spreadsheet does", () => {
    const file = readCsv(bytes('﻿Handle,Body\na,"line one\nline two"\n\nb,plain\n'))

    expect(file.headers).toEqual(["Handle", "Body"])
    expect(file.rows).toEqual([
      { row: 2, cells: ["a", "line one\nline two"] },
      { row: 4, cells: ["b", "plain"] },
    ])
  })

  it("refuses a file that isn't UTF-8", () => {
    expect(() => readCsv(Buffer.from([0x48, 0x61, 0x0a, 0xe9, 0x0a]))).toThrow(/isn't UTF-8/)
  })

  it("refuses an empty file", () => {
    expect(() => readCsv(bytes(""))).toThrow(/empty/)
  })

  it("refuses broken quoting", () => {
    expect(() => readCsv(bytes('Handle\n"open\n'))).toThrow(/isn't valid CSV/)
  })

  it("labels repeated and empty headers", () => {
    expect(readCsv(bytes("Image,,Image\n1,2,3\n")).headers).toEqual(["Image", "Column 2", "Image (2)"])
    expect(readCsv(bytes("Image,Image,Image (2),,Column 4\n1,2,3,4,5\n")).headers).toEqual([
      "Image",
      "Image (3)",
      "Image (2)",
      "Column 4 (2)",
      "Column 4",
    ])
  })

  it("refuses too many columns or rows without building them", () => {
    expect(() => readCsv(bytes(",".repeat(MAX_COLUMNS) + "\nx\n"))).toThrow(/more than 500 columns/)
    expect(() => readCsv(bytes("Handle\n" + "a\n".repeat(MAX_ROWS + 1)))).toThrow(/more than 100,000 rows/)
  })
})
