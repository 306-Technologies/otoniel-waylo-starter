import { describe, expect, it } from "vitest"

import {
  compareFacetValues,
  facetValueLabel,
  specificationText,
  splitAttributeValue,
} from "../product-attributes"

const material = {
  handle: "material",
  label: "Material",
  type: "select" as const,
  unit: null,
  rank: 0,
  options: [
    { value: "Steel", rank: 1 },
    { value: "Brass", rank: 0 },
  ],
}

const voltage = {
  handle: "voltage",
  label: "Voltage",
  type: "number" as const,
  unit: "V",
  rank: 1,
  options: [],
}

describe("product attribute facets", () => {
  it("splits a facet value on its first colon", () => {
    expect(splitAttributeValue("material:Steel: 316")).toEqual({
      handle: "material",
      value: "Steel: 316",
    })
    expect(splitAttributeValue(":Steel")).toBeUndefined()
    expect(splitAttributeValue("Steel")).toBeUndefined()
  })

  it("labels values by type", () => {
    expect(facetValueLabel(voltage, "230")).toBe("230 V")
    expect(facetValueLabel({ type: "boolean", unit: null }, "true")).toBe("Yes")
    expect(facetValueLabel(material, "Steel")).toBe("Steel")
    expect(facetValueLabel(undefined, "x")).toBe("x")
  })

  it("orders numbers numerically and options by rank", () => {
    expect(
      ["110", "24", "230"].sort((a, b) => compareFacetValues(voltage, a, b))
    ).toEqual(["24", "110", "230"])
    expect(
      ["Steel", "Other", "Brass"].sort((a, b) =>
        compareFacetValues(material, a, b)
      )
    ).toEqual(["Brass", "Steel", "Other"])
  })

  it("formats specifications for the product page", () => {
    expect(
      specificationText({
        handle: "voltage",
        label: "Voltage",
        type: "number",
        unit: "V",
        value: 230,
      })
    ).toBe("230 V")
    expect(
      specificationText({
        handle: "certifications",
        label: "Certifications",
        type: "multi_select",
        unit: null,
        value: ["CE", "RoHS"],
      })
    ).toBe("CE, RoHS")
    expect(
      specificationText({
        handle: "waterproof",
        label: "Waterproof",
        type: "boolean",
        unit: null,
        value: false,
      })
    ).toBe("No")
  })
})
