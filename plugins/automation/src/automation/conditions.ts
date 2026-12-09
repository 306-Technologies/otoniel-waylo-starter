import type { AutomationCondition, AutomationConditions } from "./types"
import { valuesAt } from "./values"

const toNumber = (value: unknown): number | null => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

const toText = (value: unknown): string =>
  value === null || value === undefined ? "" : String(value).toLowerCase()

type Ordering = "gt" | "gte" | "lt" | "lte"

const ordered = (operator: Ordering, a: number, b: number): boolean => {
  switch (operator) {
    case "gt":
      return a > b
    case "gte":
      return a >= b
    case "lt":
      return a < b
    case "lte":
      return a <= b
  }
}

const compare = (actual: unknown, rule: AutomationCondition): boolean => {
  const expected = rule.value
  switch (rule.operator) {
    case "exists":
      return actual !== null && actual !== undefined && actual !== ""
    case "eq":
    case "neq": {
      const a = toNumber(actual)
      const b = toNumber(expected)
      const equal = a !== null && b !== null ? a === b : toText(actual) === toText(expected)
      return rule.operator === "eq" ? equal : !equal
    }
    case "gt":
    case "gte":
    case "lt":
    case "lte": {
      const a = toNumber(actual)
      const b = toNumber(expected)
      if (a !== null && b !== null) {
        return ordered(rule.operator, a, b)
      }
      const at = Date.parse(String(actual))
      const bt = Date.parse(String(expected))
      return !Number.isNaN(at) && !Number.isNaN(bt) && ordered(rule.operator, at, bt)
    }
    case "contains":
      return toText(expected) !== "" && toText(actual).includes(toText(expected))
    case "in":
      return (Array.isArray(expected) ? expected : [expected]).some(
        (entry) => toText(entry) === toText(actual)
      )
  }
}

// `neq` on a list field holds only when no entry equals the value; every
// other operator matches when any entry does.
export function ruleMatches(data: unknown, rule: AutomationCondition): boolean {
  const values = valuesAt(data, rule.field)
  if (rule.operator === "neq") {
    return values.every((value) => compare(value, rule))
  }
  if (!values.length) {
    return false
  }
  return values.some((value) => compare(value, rule))
}

export function conditionsMatch(
  data: unknown,
  conditions: AutomationConditions | null | undefined
): boolean {
  if (!conditions || !conditions.rules.length) {
    return true
  }
  const results = conditions.rules.map((rule) => ruleMatches(data, rule))
  return conditions.match === "any" ? results.some(Boolean) : results.every(Boolean)
}
