import { planValueChanges } from "../plan-values"
import type { AttributeForValue } from "../values"

const attributes = new Map<string, AttributeForValue>([
  ["pattr_voltage", { label: "Voltage", type: "number", options: [] }],
  ["pattr_material", { label: "Material", type: "select", options: [{ id: "opt_steel", value: "Steel", rank: 0 }] }],
  ["pattr_finish", { label: "Finish", type: "text", options: [] }],
])

describe("planValueChanges", () => {
  it("updates values the product has and creates the others", () => {
    const plan = planValueChanges(
      [
        { attribute_id: "pattr_voltage", value: 230 },
        { attribute_id: "pattr_material", value: "opt_steel" },
      ],
      attributes,
      new Map([["pattr_voltage", "pattrval_1"]])
    )

    expect(plan).toEqual({
      ok: true,
      removals: [],
      upserts: [
        {
          id: "pattrval_1",
          attribute_id: "pattr_voltage",
          text_value: null,
          number_value: 230,
          boolean_value: null,
          option_ids: null,
        },
        {
          id: null,
          attribute_id: "pattr_material",
          text_value: null,
          number_value: null,
          boolean_value: null,
          option_ids: ["opt_steel"],
        },
      ],
    })
  })

  it("removes values set to null, and ignores null for values the product doesn't have", () => {
    const plan = planValueChanges(
      [
        { attribute_id: "pattr_voltage", value: null },
        { attribute_id: "pattr_finish", value: null },
      ],
      attributes,
      new Map([["pattr_voltage", "pattrval_1"]])
    )

    expect(plan).toEqual({ ok: true, upserts: [], removals: ["pattrval_1"] })
  })

  it("refuses the whole change on an unknown attribute or a wrong value", () => {
    expect(
      planValueChanges(
        [
          { attribute_id: "pattr_voltage", value: 230 },
          { attribute_id: "pattr_gone", value: "x" },
        ],
        attributes,
        new Map()
      )
    ).toEqual({ ok: false, message: "Product attribute with id pattr_gone was not found" })

    expect(planValueChanges([{ attribute_id: "pattr_material", value: "opt_other" }], attributes, new Map())).toEqual({
      ok: false,
      message: "Material needs one of its option IDs",
    })
  })
})
