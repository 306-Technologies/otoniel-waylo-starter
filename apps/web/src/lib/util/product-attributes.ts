import type {
  FilterableAttribute,
  ProductSpecification,
} from "@/types/product-attribute"

/** The product search index's facet for filterable attributes. */
export const ATTRIBUTE_VALUES_ATTRIBUTE = "attribute_values"

/** Splits a facet value `"<handle>:<value>"` on its first `:`. */
export const splitAttributeValue = (raw: string) => {
  const separatorIndex = raw.indexOf(":")

  if (separatorIndex <= 0) {
    return undefined
  }

  return {
    handle: raw.slice(0, separatorIndex),
    value: raw.slice(separatorIndex + 1),
  }
}

const withUnit = (value: string, unit: string | null) =>
  unit ? `${value} ${unit}` : value

const yesNo = (value: string) =>
  value === "true" ? "Yes" : value === "false" ? "No" : value

/** How one facet value reads, by its attribute's type. */
export const facetValueLabel = (
  attribute: Pick<FilterableAttribute, "type" | "unit"> | undefined,
  value: string
) => {
  if (attribute?.type === "boolean") {
    return yesNo(value)
  }

  if (attribute?.type === "number") {
    return withUnit(value, attribute.unit)
  }

  return value
}

/**
 * Orders a group's facet values: numbers numerically, choices by their option
 * rank, anything else by name.
 */
export const compareFacetValues = (
  attribute: FilterableAttribute | undefined,
  a: string,
  b: string
) => {
  if (attribute?.type === "number") {
    return Number(a) - Number(b)
  }

  if (attribute?.options.length) {
    const rank = (value: string) =>
      attribute.options.find((option) => option.value === value)?.rank ??
      Number.MAX_SAFE_INTEGER
    return rank(a) - rank(b) || a.localeCompare(b)
  }

  return a.localeCompare(b)
}

/** A specification's value as text for the product page. */
export const specificationText = (specification: ProductSpecification) => {
  const { value, unit } = specification

  if (Array.isArray(value)) {
    return value.join(", ")
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No"
  }

  return withUnit(String(value), unit)
}
