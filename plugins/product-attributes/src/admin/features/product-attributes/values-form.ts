import type { ProductAttribute, ProductAttributeValue, SetProductAttributeValues } from "./types"

// Radix selects can't hold an empty value, so "not set" is this sentinel.
export const UNSET = "__unset"

export type ValueField = string | string[]

export type ProductValuesFormValues = { values: Record<string, ValueField> }

export const toValuesForm = (
  attributes: ProductAttribute[],
  current: ProductAttributeValue[]
): ProductValuesFormValues => {
  const byAttribute = new Map(current.map((value) => [value.attribute_id, value.value]))
  return {
    values: Object.fromEntries(
      attributes.map((attribute) => {
        const value = byAttribute.get(attribute.id)
        if (attribute.type === "multi_select") {
          return [attribute.id, Array.isArray(value) ? value : []]
        }
        if (attribute.type === "boolean" || attribute.type === "select") {
          return [attribute.id, value === undefined || Array.isArray(value) ? UNSET : String(value)]
        }
        return [attribute.id, value === undefined || Array.isArray(value) ? "" : String(value)]
      })
    ),
  }
}

type Entry = SetProductAttributeValues["values"][number]

export type ValuesBody = { ok: true; body: SetProductAttributeValues } | { ok: false; attributeId: string }

// Every attribute is sent: an empty field clears the product's value, which
// is a no-op when it had none.
export const toValuesBody = (attributes: ProductAttribute[], form: ProductValuesFormValues): ValuesBody => {
  const entries: Entry[] = []
  for (const attribute of attributes) {
    const field = form.values[attribute.id]
    if (attribute.type === "multi_select") {
      const ids = Array.isArray(field) ? field : []
      entries.push({ attribute_id: attribute.id, value: ids.length ? ids : null })
      continue
    }
    const text = typeof field === "string" ? field.trim() : ""
    if (!text || text === UNSET) {
      entries.push({ attribute_id: attribute.id, value: null })
      continue
    }
    if (attribute.type === "number") {
      const number = Number(text)
      if (!Number.isFinite(number)) {
        return { ok: false, attributeId: attribute.id }
      }
      entries.push({ attribute_id: attribute.id, value: number })
      continue
    }
    entries.push({ attribute_id: attribute.id, value: attribute.type === "boolean" ? text === "true" : text })
  }
  return { ok: true, body: { values: entries } }
}

export const describeValue = (attribute: ProductAttribute, value: ProductAttributeValue["value"]): string => {
  const optionText = (id: string) => attribute.options.find((option) => option.id === id)?.value ?? id
  if (Array.isArray(value)) {
    return value.map(optionText).join(", ")
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No"
  }
  if (attribute.type === "select" && typeof value === "string") {
    return optionText(value)
  }
  return attribute.unit ? `${value} ${attribute.unit}` : String(value)
}
