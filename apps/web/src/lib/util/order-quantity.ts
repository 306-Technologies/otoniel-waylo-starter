import type { VariantWithQuantityRule } from "@/types/quantity-rule"

export type QuantityRule = { min: number; step: number }

export const quantityRule = (
  variant: VariantWithQuantityRule | null | undefined
): QuantityRule => ({
  min: variant?.quantity_rule?.min_quantity ?? 1,
  step: variant?.quantity_rule?.increment ?? 1,
})

/**
 * The orderable quantity for `value`: rounded up to a whole step and at least the minimum, or
 * the largest one under `max`. 0 when `value` is 0 or nothing fits. The cart enforces the
 * rule; this only keeps the input on quantities it will accept.
 */
export const fitQuantity = (
  rule: QuantityRule,
  value: number,
  max = Infinity
): number => {
  if (!(value > 0)) return 0
  const up = Math.max(rule.min, Math.ceil(value / rule.step) * rule.step)
  if (up <= max) return up
  const down = Math.floor(max / rule.step) * rule.step
  return down >= rule.min ? down : 0
}

/** One step up or down; stepping below the minimum gives 0. */
export const stepQuantity = (
  rule: QuantityRule,
  current: number,
  direction: 1 | -1,
  max = Infinity
): number => {
  if (direction === -1) {
    const next = current - rule.step
    return next < rule.min ? 0 : fitQuantity(rule, next, max)
  }
  return fitQuantity(rule, current > 0 ? current + rule.step : rule.min, max) || current
}

/** "Case of 12 · min 24", "Multiples of 5 · min 10", "Min 10", or null for any quantity. */
export const quantityRuleHint = (
  variant: VariantWithQuantityRule | null | undefined
): string | null => {
  const rule = variant?.quantity_rule
  if (!rule) return null
  const min = rule.min_quantity > rule.increment ? ` · min ${rule.min_quantity}` : ""
  if (rule.sold_by === "case") return `Case of ${rule.increment}${min}`
  if (rule.increment > 1) return `Multiples of ${rule.increment}${min}`
  return rule.min_quantity > 1 ? `Min ${rule.min_quantity}` : null
}
