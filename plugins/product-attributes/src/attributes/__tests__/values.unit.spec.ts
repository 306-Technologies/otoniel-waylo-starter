import {
  type AttributeForValue,
  type AttributeType,
  type StoredAttributeValue,
  toAdminValue,
  toStoredValue,
  toStoreValue,
} from "../values"

const attribute = (type: AttributeType): AttributeForValue => ({
  label: "Material",
  type,
  options: [
    { id: "opt_steel", value: "Steel", rank: 1 },
    { id: "opt_brass", value: "Brass", rank: 0 },
  ],
})

const stored = (fields: Partial<StoredAttributeValue>): StoredAttributeValue => ({
  text_value: null,
  number_value: null,
  boolean_value: null,
  option_ids: null,
  ...fields,
})

describe("toStoredValue", () => {
  it("trims text and refuses empty or non-text values", () => {
    expect(toStoredValue(attribute("text"), "  Brushed  ")).toEqual({
      ok: true,
      value: stored({ text_value: "Brushed" }),
    })
    expect(toStoredValue(attribute("text"), "   ")).toEqual({
      ok: false,
      message: "Material needs text of 1 to 1000 characters",
    })
    expect(toStoredValue(attribute("text"), 12).ok).toBe(false)
    expect(toStoredValue(attribute("text"), "x".repeat(1001)).ok).toBe(false)
  })

  it("accepts finite numbers only", () => {
    expect(toStoredValue(attribute("number"), 0)).toEqual({ ok: true, value: stored({ number_value: 0 }) })
    expect(toStoredValue(attribute("number"), -2.5)).toEqual({ ok: true, value: stored({ number_value: -2.5 }) })
    expect(toStoredValue(attribute("number"), "230").ok).toBe(false)
    expect(toStoredValue(attribute("number"), Number.NaN).ok).toBe(false)
    expect(toStoredValue(attribute("number"), Number.POSITIVE_INFINITY).ok).toBe(false)
  })

  it("accepts booleans only", () => {
    expect(toStoredValue(attribute("boolean"), false)).toEqual({ ok: true, value: stored({ boolean_value: false }) })
    expect(toStoredValue(attribute("boolean"), "true").ok).toBe(false)
  })

  it("accepts one of the attribute's own options for select", () => {
    expect(toStoredValue(attribute("select"), "opt_steel")).toEqual({
      ok: true,
      value: stored({ option_ids: ["opt_steel"] }),
    })
    expect(toStoredValue(attribute("select"), "opt_other").ok).toBe(false)
    expect(toStoredValue(attribute("select"), ["opt_steel"]).ok).toBe(false)
  })

  it("accepts a deduplicated list of own options for multi select", () => {
    expect(toStoredValue(attribute("multi_select"), ["opt_steel", "opt_brass", "opt_steel"])).toEqual({
      ok: true,
      value: stored({ option_ids: ["opt_steel", "opt_brass"] }),
    })
    expect(toStoredValue(attribute("multi_select"), []).ok).toBe(false)
    expect(toStoredValue(attribute("multi_select"), ["opt_steel", "opt_other"]).ok).toBe(false)
    expect(toStoredValue(attribute("multi_select"), "opt_steel").ok).toBe(false)
  })
})

describe("reading stored values", () => {
  it("returns option IDs for the admin and option texts for the store, by rank", () => {
    const value = stored({ option_ids: ["opt_steel", "opt_brass"] })
    expect(toAdminValue(attribute("multi_select"), value)).toEqual(["opt_brass", "opt_steel"])
    expect(toStoreValue(attribute("multi_select"), value)).toEqual(["Brass", "Steel"])
    expect(toStoreValue(attribute("select"), stored({ option_ids: ["opt_steel"] }))).toBe("Steel")
  })

  it("drops options deleted after the value was set", () => {
    expect(toStoreValue(attribute("multi_select"), stored({ option_ids: ["opt_gone", "opt_steel"] }))).toEqual([
      "Steel",
    ])
    expect(toStoreValue(attribute("select"), stored({ option_ids: ["opt_gone"] }))).toBeNull()
    expect(toAdminValue(attribute("multi_select"), stored({ option_ids: ["opt_gone"] }))).toBeNull()
  })

  it("returns scalar values as stored", () => {
    expect(toStoreValue(attribute("number"), stored({ number_value: 230 }))).toBe(230)
    expect(toStoreValue(attribute("boolean"), stored({ boolean_value: false }))).toBe(false)
    expect(toAdminValue(attribute("text"), stored({ text_value: "Brushed" }))).toBe("Brushed")
  })
})
