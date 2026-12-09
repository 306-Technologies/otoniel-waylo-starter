import type { SearchTypes } from "@medusajs/framework/types"
import { MedusaError, searchValueToNumber } from "@medusajs/framework/utils"

import type {
  FieldKind,
  FieldPlan,
  IndexPlan,
  TypesenseCollectionSchema,
  TypesenseField,
  TypesenseFieldType,
} from "./types"

export const PROVIDER = "typesense"

const MAX_WEIGHT = 127

const SCALAR_TYPES: Record<FieldKind, TypesenseFieldType> = {
  keyword: "string",
  text: "string",
  integer: "int64",
  float: "float",
  boolean: "bool",
  date: "int64",
}

const ARRAY_TYPES: Record<FieldKind, TypesenseFieldType> = {
  keyword: "string[]",
  text: "string[]",
  integer: "int64[]",
  float: "float[]",
  boolean: "bool[]",
  date: "int64[]",
}

const unsupported = (index: string, message: string) =>
  new MedusaError(
    MedusaError.Types.INVALID_DATA,
    `Search index "${index}" can't be held in Typesense: ${message}`,
  )

const isFieldKind = (kind: string): kind is FieldKind => kind in SCALAR_TYPES

const weightOf = (searchable: SearchTypes.SearchFieldDefinition["searchable"]) => {
  const weight = typeof searchable === "object" ? (searchable.weight ?? 1) : 1
  return Math.min(MAX_WEIGHT, Math.max(0, Math.round(weight)))
}

// Typesense keys every document by a string `id`, has no nested objects without
// `enable_nested_fields`, and embeds vectors with its own models, so the first version holds
// flat scalar and array fields only.
export function planIndex(definition: SearchTypes.ResolvedSearchIndexDefinition): IndexPlan {
  if (definition.primary_key !== "id") {
    throw unsupported(definition.name, `the primary key must be "id"`)
  }
  if (definition.settings.distinct_attribute) {
    throw unsupported(definition.name, "distinct_attribute is not supported")
  }
  const plan: IndexPlan = new Map()
  for (const [name, field] of Object.entries(definition.fields)) {
    if (!isFieldKind(field.type)) {
      throw unsupported(definition.name, `field "${name}" has type "${field.type}"`)
    }
    plan.set(name, {
      kind: field.type,
      array: field.array === true,
      searchable: !!field.searchable && (field.type === "text" || field.type === "keyword"),
      weight: weightOf(field.searchable),
      filterable: field.filterable === true,
      sortable: field.sortable === true,
      facetable: !!field.facetable,
      retrievable: field.retrievable !== false,
    })
  }
  return plan
}

const typesenseField = (name: string, field: FieldPlan): TypesenseField => {
  const indexed = field.searchable || field.filterable || field.sortable || field.facetable
  return {
    name,
    type: (field.array ? ARRAY_TYPES : SCALAR_TYPES)[field.kind],
    optional: true,
    ...(indexed ? {} : { index: false }),
    ...(field.facetable ? { facet: true } : {}),
    ...(field.sortable && !field.array ? { sort: true } : {}),
  }
}

export function collectionSchema(
  physicalName: string,
  definition: SearchTypes.ResolvedSearchIndexDefinition,
): TypesenseCollectionSchema {
  const plan = planIndex(definition)
  return {
    ...definition.settings.provider_options?.[PROVIDER],
    name: physicalName,
    fields: [...plan.entries()]
      .filter(([name]) => name !== "id")
      .map(([name, field]) => typesenseField(name, field)),
  }
}

const toNumber = (value: unknown) => searchValueToNumber(value, true) ?? null

// Dates are held as epoch milliseconds so they can be filtered and sorted as numbers.
export function toTypesenseDocument(
  document: SearchTypes.SearchDocument,
  plan: IndexPlan,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...document, id: String(document.id) }
  for (const [name, field] of plan) {
    if (field.kind !== "date" || out[name] === undefined || out[name] === null) continue
    const value = out[name]
    out[name] = Array.isArray(value) ? value.map(toNumber) : toNumber(value)
  }
  return out
}

const toIso = (value: unknown) =>
  typeof value === "number" ? new Date(value).toISOString() : value

export function fromTypesenseDocument(
  document: Record<string, unknown>,
  plan: IndexPlan,
): Record<string, unknown> {
  const out = { ...document }
  for (const [name, field] of plan) {
    if (field.kind !== "date" || !(name in out)) continue
    const value = out[name]
    out[name] = Array.isArray(value) ? value.map(toIso) : toIso(value)
  }
  return out
}
