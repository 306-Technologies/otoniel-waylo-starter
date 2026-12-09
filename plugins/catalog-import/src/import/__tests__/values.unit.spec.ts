import { htmlToText, parseAmount, parseInteger, slugify, splitEscaped, toGrams, ValueError } from "../values"

describe("htmlToText", () => {
  it("keeps paragraphs and list items and decodes entities", () => {
    expect(
      htmlToText("<p>Soft &amp; warm</p><ul><li>Cotton</li><li>Machine&#39;s wash</li></ul><script>x()</script>"),
    ).toBe("Soft & warm\n\n- Cotton\n- Machine's wash")
  })
})

describe("htmlToText on hostile input", () => {
  it("stays linear on unclosed tags and long whitespace", () => {
    const started = Date.now()
    htmlToText("<".repeat(60_000))
    htmlToText(" ".repeat(60_000) + "x")
    htmlToText("<a".repeat(30_000) + ">")
    expect(Date.now() - started).toBeLessThan(1000)
  })

  it("refuses descriptions over 64 KB and keeps impossible entities as written", () => {
    expect(() => htmlToText("x".repeat(64 * 1024 + 1))).toThrow("The description is longer than 64 KB")
    expect(htmlToText("&#99999999; &#x110000; &copy;")).toBe("&#99999999; &#x110000; &copy;")
  })
})

describe("parseAmount", () => {
  it("reads dot decimals and empty values", () => {
    expect(parseAmount("19.99", "Price")).toBe(19.99)
    expect(parseAmount("", "Price")).toBeNull()
  })

  it("refuses symbols, comma decimals and negatives", () => {
    expect(() => parseAmount("$5", "Price")).toThrow(ValueError)
    expect(() => parseAmount("5,99", "Price")).toThrow('Price is not a number: "5,99"')
    expect(() => parseAmount("-1", "Price")).toThrow(/negative/)
    expect(() => parseAmount("x".repeat(500), "Price")).toThrow(`Price is not a number: "${"x".repeat(100)}…"`)
  })
})

describe("parseInteger", () => {
  it("clamps negative stock to zero and refuses fractions", () => {
    expect(parseInteger("-3", "Stock")).toBe(0)
    expect(parseInteger("4.0", "Stock")).toBe(4)
    expect(() => parseInteger("1.5", "Stock")).toThrow(/whole number/)
  })
})

describe("slugify", () => {
  it("builds a handle from a title", () => {
    expect(slugify("Crème Brûlée — Large!")).toBe("creme-brulee-large")
  })
})

describe("splitEscaped and toGrams", () => {
  it("keeps an escaped comma inside one value", () => {
    expect(splitEscaped("Bags\\, totes > Canvas, Sale")).toEqual(["Bags, totes > Canvas", "Sale"])
  })

  it("converts known units and refuses unknown ones", () => {
    expect(toGrams(2, "lbs")).toBe(907.18)
    expect(toGrams(1.5, "Kilogram")).toBe(1500)
    expect(toGrams(3, "кг")).toBeNull()
    expect(toGrams(3, "")).toBeNull()
  })
})
