import { toAttributeValues } from "../../search/helpers/attribute-values";

const attribute = (
  handle: string,
  type: string,
  is_filterable = true,
  options: { id: string; value: string }[] = [],
) => ({ handle, type, is_filterable, options });

describe("toAttributeValues", () => {
  it("indexes filterable attributes as handle:value facets", () => {
    const values = toAttributeValues([
      { text_value: " Brushed ", attribute: attribute("finish", "text") },
      { number_value: "230.50", attribute: attribute("voltage", "number") },
      { boolean_value: false, attribute: attribute("waterproof", "boolean") },
      {
        option_ids: ["opt_steel"],
        attribute: attribute("material", "select", true, [
          { id: "opt_steel", value: "Stainless steel" },
          { id: "opt_brass", value: "Brass" },
        ]),
      },
      {
        option_ids: ["opt_ce", "opt_rohs"],
        attribute: attribute("certifications", "multi_select", true, [
          { id: "opt_ce", value: "CE" },
          { id: "opt_rohs", value: "RoHS" },
        ]),
      },
    ]);

    expect(values).toEqual([
      "finish:Brushed",
      "voltage:230.5",
      "waterproof:false",
      "material:Stainless steel",
      "certifications:CE",
      "certifications:RoHS",
    ]);
  });

  it("leaves out attributes that aren't filterable, and empty values", () => {
    expect(
      toAttributeValues([
        { text_value: "Internal", attribute: attribute("note", "text", false) },
        { text_value: "   ", attribute: attribute("finish", "text") },
        { number_value: null, attribute: attribute("voltage", "number") },
        { boolean_value: null, attribute: attribute("waterproof", "boolean") },
        { text_value: "Orphan", attribute: null },
        null,
      ]),
    ).toEqual([]);
    expect(toAttributeValues(undefined)).toEqual([]);
  });

  it("drops options deleted after the value was set", () => {
    expect(
      toAttributeValues([
        {
          option_ids: ["opt_gone", "opt_ce"],
          attribute: attribute("certifications", "multi_select", true, [
            { id: "opt_ce", value: "CE" },
          ]),
        },
      ]),
    ).toEqual(["certifications:CE"]);
  });
});
