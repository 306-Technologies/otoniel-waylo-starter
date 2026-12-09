import type { QuantityRule } from "./types"

// Plain-language readings of a quantity rule for the admin card and the form preview.

export type RuleShape = Pick<QuantityRule, "sold_by" | "increment" | "min_quantity">

export const count = (value: number, one: string, many = `${one}s`) => `${value} ${value === 1 ? one : many}`

export const soldByLabel = (rule: RuleShape) => (rule.sold_by === "case" ? "Sold in full cases" : "Sold by the unit")

/** The first quantities a buyer can order: the minimum, then one step at a time. */
export const allowedQuantities = (rule: RuleShape, how: number): number[] =>
  Array.from({ length: how }, (_, index) => rule.min_quantity + index * rule.increment)

export type RefusedExample = { quantity: number; reason: string }

/** One quantity below the minimum and one off the step, where the rule has them. */
export const refusedExamples = (rule: RuleShape): RefusedExample[] => {
  const examples: RefusedExample[] = []
  if (rule.min_quantity > 1) {
    examples.push({ quantity: Math.floor(rule.min_quantity / 2), reason: `below the ${rule.min_quantity} minimum` })
  }
  if (rule.increment > 1) {
    examples.push({
      quantity: rule.min_quantity + 1,
      reason: rule.sold_by === "case" ? "not a full case" : `not a multiple of ${rule.increment}`,
    })
  }
  return examples
}

/** The rows of the variant page card. */
export const ruleRows = (rule: RuleShape): { label: string; value: string }[] => {
  if (rule.sold_by === "case") {
    const cases = rule.min_quantity / rule.increment
    return [
      { label: "Case size", value: count(rule.increment, "unit") },
      { label: "Minimum order", value: `${count(cases, "case")} (${count(rule.min_quantity, "unit")})` },
    ]
  }
  return [
    { label: "Minimum order", value: count(rule.min_quantity, "unit") },
    ...(rule.increment > 1 ? [{ label: "Order in steps of", value: count(rule.increment, "unit") }] : []),
  ]
}

/** The hint under the step size field. */
export const stepHint = (rule: RuleShape): string => {
  if (rule.increment === 1) {
    return "Any quantity from the minimum is allowed."
  }
  const [first, second, third] = allowedQuantities(rule, 3)
  return `${first}, ${second} and ${third} are allowed. ${rule.min_quantity + 1} is not.`
}

/**
 * The note buyers see next to the variant on the product page, or null when there is none.
 * Mirrors quantityRuleHint in apps/web/src/lib/util/order-quantity.ts: change both together.
 */
export const productPageHint = (rule: RuleShape): string | null => {
  const min = rule.min_quantity > rule.increment ? ` · min ${rule.min_quantity}` : ""
  if (rule.sold_by === "case") {
    return `Case of ${rule.increment}${min}`
  }
  if (rule.increment > 1) {
    return `Multiples of ${rule.increment}${min}`
  }
  return rule.min_quantity > 1 ? `Min ${rule.min_quantity}` : null
}
