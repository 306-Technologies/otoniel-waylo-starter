export const ATTRIBUTE_TYPES = ["text", "number", "boolean", "select", "multi_select"] as const

export type AttributeType = (typeof ATTRIBUTE_TYPES)[number]

export type AttributeValueInput = string | number | boolean | string[]

export type StoreAttributeValue = string | number | boolean | string[]

export type StoredAttributeValue = {
  text_value: string | null
  number_value: number | null
  boolean_value: boolean | null
  option_ids: string[] | null
}

export type AttributeOptionRef = { id: string; value: string; rank: number }

export type AttributeForValue = {
  label: string
  type: AttributeType
  options: AttributeOptionRef[]
}

export type ValueCheck = { ok: true; value: StoredAttributeValue } | { ok: false; message: string }

export const TEXT_VALUE_MAX_LENGTH = 1000
export const MULTI_SELECT_MAX_OPTIONS = 50

export const isChoiceType = (type: AttributeType): boolean => type === "select" || type === "multi_select"

const EMPTY: StoredAttributeValue = { text_value: null, number_value: null, boolean_value: null, option_ids: null }

export type StoredValueRow = {
  text_value: string | null
  number_value: unknown
  boolean_value: boolean | null
  option_ids: string[] | null
}

export const storedFromRow = (row: StoredValueRow): StoredAttributeValue => ({
  text_value: row.text_value,
  number_value: row.number_value === null || row.number_value === undefined ? null : Number(row.number_value),
  boolean_value: row.boolean_value,
  option_ids: row.option_ids,
})

const fail =(attribute: AttributeForValue, expected: string): ValueCheck => ({
  ok: false,
  message: `${attribute.label} needs ${expected}`,
})

export function toStoredValue(attribute: AttributeForValue, value: unknown): ValueCheck {
  const optionIds = new Set(attribute.options.map((option) => option.id))

  switch (attribute.type) {
    case "text": {
      const text = typeof value === "string" ? value.trim() : ""
      if (!text || text.length > TEXT_VALUE_MAX_LENGTH) {
        return fail(attribute, `text of 1 to ${TEXT_VALUE_MAX_LENGTH} characters`)
      }
      return { ok: true, value: { ...EMPTY, text_value: text } }
    }
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value)) {
        return fail(attribute, "a number")
      }
      return { ok: true, value: { ...EMPTY, number_value: value } }
    case "boolean":
      if (typeof value !== "boolean") {
        return fail(attribute, "true or false")
      }
      return { ok: true, value: { ...EMPTY, boolean_value: value } }
    case "select":
      if (typeof value !== "string" || !optionIds.has(value)) {
        return fail(attribute, "one of its option IDs")
      }
      return { ok: true, value: { ...EMPTY, option_ids: [value] } }
    case "multi_select": {
      if (!Array.isArray(value) || !value.length || value.length > MULTI_SELECT_MAX_OPTIONS) {
        return fail(attribute, `1 to ${MULTI_SELECT_MAX_OPTIONS} of its option IDs`)
      }
      if (!value.every((id): id is string => typeof id === "string" && optionIds.has(id))) {
        return fail(attribute, "option IDs of its own")
      }
      return { ok: true, value: { ...EMPTY, option_ids: [...new Set(value)] } }
    }
  }
}

const liveOptions = (attribute: AttributeForValue, stored: StoredAttributeValue): AttributeOptionRef[] => {
  const ids = new Set(stored.option_ids ?? [])
  return attribute.options
    .filter((option) => ids.has(option.id))
    .sort((a, b) => a.rank - b.rank || a.value.localeCompare(b.value))
}

// Options deleted after the value was set are dropped, so a choice value
// with none left reads as no value.
export function toAdminValue(attribute: AttributeForValue, stored: StoredAttributeValue): AttributeValueInput | null {
  switch (attribute.type) {
    case "text":
      return stored.text_value
    case "number":
      return stored.number_value
    case "boolean":
      return stored.boolean_value
    case "select":
      return liveOptions(attribute, stored)[0]?.id ?? null
    case "multi_select": {
      const ids = liveOptions(attribute, stored).map((option) => option.id)
      return ids.length ? ids : null
    }
  }
}

export function toStoreValue(attribute: AttributeForValue, stored: StoredAttributeValue): StoreAttributeValue | null {
  switch (attribute.type) {
    case "text":
    case "number":
    case "boolean":
      return toAdminValue(attribute, stored)
    case "select":
      return liveOptions(attribute, stored)[0]?.value ?? null
    case "multi_select": {
      const values = liveOptions(attribute, stored).map((option) => option.value)
      return values.length ? values : null
    }
  }
}
