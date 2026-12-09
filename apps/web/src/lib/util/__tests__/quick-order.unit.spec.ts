import { describe, expect, it } from "vitest"

import { parseSkuLines } from "../quick-order"

describe("parseSkuLines", () => {
  it("reads a SKU and quantity per line with any separator", () => {
    expect(parseSkuLines("TOWEL-12, 24\nMOP-1\t3\nBRUSH 2\n\n")).toEqual([
      { sku: "TOWEL-12", quantity: 24 },
      { sku: "MOP-1", quantity: 3 },
      { sku: "BRUSH", quantity: 2 },
    ])
  })

  it("defaults a missing quantity to 1 and sends an unreadable one as 0", () => {
    expect(parseSkuLines("SOAP\nGLOVES, lots")).toEqual([
      { sku: "SOAP", quantity: 1 },
      { sku: "GLOVES", quantity: 0 },
    ])
  })
})
