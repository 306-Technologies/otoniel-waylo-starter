import type { SearchTypes } from "@medusajs/framework/types"
import { MedusaError, searchValueToBoolean, searchValueToNumber } from "@medusajs/framework/utils"

import type { FieldPlan, IndexPlan } from "./types"

type FilterValue = SearchTypes.SearchFilterValue
type OperatorMap = SearchTypes.SearchOperatorMap<FilterValue>

const OPERATORS = new Set<string>([
  "$eq", "$ne", "$in", "$nin", "$lt", "$lte", "$gt", "$gte",
  "$exists", "$contains", "$overlaps", "$prefix", "$like",
])

const RANGE: Record<string, string> = { $lt: "<", $lte: "<=", $gt: ">", $gte: ">=" }

const ID_FIELD: FieldPlan = {
  kind: "keyword",
  array: false,
  searchable: false,
  weight: 0,
  filterable: true,
  sortable: false,
  facetable: false,
  retrievable: true,
}

const invalid = (message: string) => new MedusaError(MedusaError.Types.INVALID_DATA, message)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Date)

const isOperatorMap = (value: unknown): value is OperatorMap =>
  isRecord(value) && Object.keys(value).length > 0 && Object.keys(value).every((key) => OPERATORS.has(key))

const isFilterValue = (value: unknown): value is FilterValue =>
  value === null ||
  value instanceof Date ||
  ["string", "number", "boolean"].includes(typeof value)

// Backticks quote a string in filter_by, and Typesense has no way to escape one inside it.
const stringLiteral = (path: string, value: string) => {
  if (value.includes("`")) throw invalid(`Filter on "${path}" can't contain a backtick`)
  return `\`${value}\``
}

const literal = (path: string, field: FieldPlan, value: FilterValue): string => {
  if (value === null) throw invalid(`Filter on "${path}" can't compare with null`)
  switch (field.kind) {
    case "integer":
    case "float":
    case "date": {
      const number = searchValueToNumber(value, field.kind === "date")
      if (number === undefined) throw invalid(`Filter on "${path}" needs a number`)
      return String(number)
    }
    case "boolean":
      return String(searchValueToBoolean(value))
    default:
      return stringLiteral(path, value instanceof Date ? value.toISOString() : String(value))
  }
}

const one = (path: string, operator: string, operand: unknown): FilterValue => {
  if (!isFilterValue(operand)) throw invalid(`${operator} on "${path}" needs a single value`)
  return operand
}

const many = (path: string, operator: string, operand: unknown): FilterValue[] => {
  if (!Array.isArray(operand)) throw invalid(`${operator} on "${path}" needs a list`)
  return operand.map((item) => one(path, operator, item))
}

const list = (path: string, field: FieldPlan, values: FilterValue[]) =>
  `[${values.map((value) => literal(path, field, value)).join(", ")}]`

const isNumeric = (field: FieldPlan) =>
  field.kind === "integer" || field.kind === "float" || field.kind === "date"

const fieldFilter = (path: string, field: FieldPlan, value: unknown): string[] => {
  if (Array.isArray(value)) return fieldFilter(path, field, { $in: value })
  if (isFilterValue(value)) return fieldFilter(path, field, { $eq: value })
  if (!isOperatorMap(value)) throw invalid(`Filter on "${path}" is not a value or an operator map`)

  const parts: string[] = []
  for (const [operator, operand] of Object.entries(value)) {
    if (operand === undefined) continue
    switch (operator) {
      case "$eq":
        parts.push(`${path}:=${literal(path, field, one(path, operator, operand))}`)
        break
      case "$ne":
        parts.push(`${path}:!=${literal(path, field, one(path, operator, operand))}`)
        break
      case "$in":
      case "$overlaps": {
        const values = many(path, operator, operand)
        if (!values.length) throw invalid(`${operator} on "${path}" needs at least one value`)
        parts.push(`${path}:=${list(path, field, values)}`)
        break
      }
      case "$nin": {
        const values = many(path, operator, operand)
        if (values.length) parts.push(`${path}:!=${list(path, field, values)}`)
        break
      }
      case "$contains":
        if (!field.array) throw invalid(`$contains needs an array field, "${path}" is not one`)
        for (const item of Array.isArray(operand) ? many(path, operator, operand) : [one(path, operator, operand)]) {
          parts.push(`${path}:=${literal(path, field, item)}`)
        }
        break
      case "$lt":
      case "$lte":
      case "$gt":
      case "$gte":
        if (!isNumeric(field) || field.array) {
          throw invalid(`${operator} needs a single number or date field, "${path}" is not one`)
        }
        parts.push(`${path}:${RANGE[operator]}${literal(path, field, one(path, operator, operand))}`)
        break
      case "$prefix":
        if (field.kind !== "keyword" || typeof operand !== "string") {
          throw invalid(`$prefix needs a keyword field and a string, on "${path}"`)
        }
        parts.push(`${path}:=${stringLiteral(path, operand)}*`)
        break
      default:
        throw invalid(`${operator} is not supported on Typesense`)
    }
  }
  return parts
}

const group = (parts: string[], joiner: " && " | " || ") =>
  parts.length === 1 ? parts[0] : `(${parts.join(joiner)})`

// Compiles the module's filter tree to Typesense's filter_by. Operators Typesense can't express
// ($not, $exists, $like) are refused rather than approximated.
export function compileFilters(
  filters: SearchTypes.SearchFilters | undefined,
  plan: IndexPlan,
): string | undefined {
  const compile = (node: SearchTypes.SearchFilters): string[] => {
    const parts: string[] = []
    for (const [key, value] of Object.entries(node)) {
      if (key === "q" || value === undefined) continue
      if (key === "$and" || key === "$or") {
        if (!Array.isArray(value)) throw invalid(`${key} needs a list of filters`)
        const branches = value.map((branch) => {
          if (!isRecord(branch)) throw invalid(`${key} needs a list of filters`)
          return compile(branch)
        })
        if (key === "$and") {
          parts.push(...branches.flat())
        } else if (branches.length && branches.every((branch) => branch.length)) {
          parts.push(group(branches.map((branch) => group(branch, " && ")), " || "))
        }
        continue
      }
      if (key.startsWith("$")) throw invalid(`${key} is not supported on Typesense`)
      const field = key === "id" ? ID_FIELD : plan.get(key)
      if (!field?.filterable) throw invalid(`Field "${key}" is not filterable`)
      parts.push(...fieldFilter(key, field, value))
    }
    return parts
  }

  const parts = filters ? compile(filters) : []
  return parts.length ? parts.join(" && ") : undefined
}
