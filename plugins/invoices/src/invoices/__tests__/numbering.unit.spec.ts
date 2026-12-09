import { assertNextNumberAvailable, formatInvoiceNumber, nextDisplayNumber } from "../numbering"

describe("formatInvoiceNumber", () => {
  it("pads the number to six digits after the prefix", () => {
    expect(formatInvoiceNumber("INV-", 42)).toBe("INV-000042")
  })

  it("keeps numbers longer than six digits", () => {
    expect(formatInvoiceNumber("", 1234567)).toBe("1234567")
  })
})

describe("nextDisplayNumber", () => {
  it("starts at the configured number when nothing was issued", () => {
    expect(nextDisplayNumber(null, 1)).toBe(1)
    expect(nextDisplayNumber(null, 1000)).toBe(1000)
  })

  it("follows the highest number issued", () => {
    expect(nextDisplayNumber(41, 1)).toBe(42)
  })

  it("jumps to a configured number above the highest issued", () => {
    expect(nextDisplayNumber(41, 500)).toBe(500)
  })
})

describe("assertNextNumberAvailable", () => {
  it("accepts any number when nothing was issued", () => {
    expect(() => assertNextNumberAvailable(1, null)).not.toThrow()
  })

  it("accepts a number above the highest issued", () => {
    expect(() => assertNextNumberAvailable(42, 41)).not.toThrow()
  })

  it("refuses a number already issued", () => {
    expect(() => assertNextNumberAvailable(41, 41)).toThrow("must be above 41")
    expect(() => assertNextNumberAvailable(3, 41)).toThrow("must be above 41")
  })
})
