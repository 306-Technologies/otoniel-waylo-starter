import { search } from "@medusajs/framework/utils";

/**
 * Filterable product attributes (the product-attributes plugin), flattened into
 * `"<handle>:<value>"` entries like `option_values`: `material:Steel`,
 * `voltage:230`, `waterproof:true`. One field keeps the index schema fixed, so
 * adding an attribute never rebuilds it; the storefront splits on the first `:`
 * and labels the group from `GET /store/product-attributes`.
 */
export const attributeValueFields = {
  attribute_values: search
    .keyword()
    .array()
    .searchable({ weight: 1 })
    .filterable()
    .facetable()
    .retrievable(),
};

export const ATTRIBUTE_VALUE_GRAPH_FIELDS = [
  "product_attribute_values.text_value",
  "product_attribute_values.number_value",
  "product_attribute_values.boolean_value",
  "product_attribute_values.option_ids",
  "product_attribute_values.attribute.handle",
  "product_attribute_values.attribute.type",
  "product_attribute_values.attribute.is_filterable",
  "product_attribute_values.attribute.options.id",
  "product_attribute_values.attribute.options.value",
];

export type AttributeValueRow = {
  text_value?: string | null;
  number_value?: number | string | null;
  boolean_value?: boolean | null;
  option_ids?: string[] | null;
  attribute?: {
    handle?: string | null;
    type?: string | null;
    is_filterable?: boolean | null;
    options?: ({ id?: string | null; value?: string | null } | null)[] | null;
  } | null;
} | null;

function valuesOf(row: NonNullable<AttributeValueRow>): string[] {
  switch (row.attribute?.type) {
    case "text":
      return [row.text_value?.trim() ?? ""];
    case "number": {
      const number = Number(row.number_value ?? Number.NaN);
      return Number.isFinite(number) ? [String(number)] : [];
    }
    case "boolean":
      return typeof row.boolean_value === "boolean"
        ? [String(row.boolean_value)]
        : [];
    case "select":
    case "multi_select": {
      const ids = new Set(row.option_ids ?? []);
      // Options deleted after the value was set are no longer read.
      return (row.attribute.options ?? [])
        .filter((option) => !!option?.id && ids.has(option.id))
        .map((option) => option?.value?.trim() ?? "");
    }
    default:
      return [];
  }
}

export function toAttributeValues(
  rows: AttributeValueRow[] | null | undefined,
): string[] {
  const entries = (rows ?? []).flatMap((row) => {
    const handle = row?.attribute?.handle?.trim();

    if (!row || !handle || !row.attribute?.is_filterable) {
      return [];
    }

    return valuesOf(row)
      .filter(Boolean)
      .map((value) => `${handle}:${value}`);
  });

  return Array.from(new Set(entries));
}
