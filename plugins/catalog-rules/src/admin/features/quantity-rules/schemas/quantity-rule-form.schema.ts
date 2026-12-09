import { z } from "zod"
import type { RuleShape } from "../describe"
import type { SoldBy, UpsertQuantityRule } from "../types"

const wholeNumber = (max: number) =>
  z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= max, {
      message: `Enter a whole number from 1 to ${max}`,
    })

// The case count is entered for case rules and turned into units on save.
export const QuantityRuleFormSchema = z
  .object({
    sold_by: z.enum(["unit", "case"]),
    increment: wholeNumber(10000),
    minimum: wholeNumber(100000),
  })
  .refine((values) => values.sold_by === "case" || Number(values.minimum) % Number(values.increment) === 0, {
    path: ["minimum"],
    message: "The minimum must be a multiple of the increment",
  })
  .refine((values) => values.sold_by === "unit" || Number(values.minimum) * Number(values.increment) <= 100000, {
    path: ["minimum"],
    message: "The minimum can be at most 100000 units",
  })

export type QuantityRuleFormValues = z.infer<typeof QuantityRuleFormSchema>

export const toFormValues = (rule: RuleShape | null): QuantityRuleFormValues =>
  rule
    ? {
        sold_by: rule.sold_by,
        increment: String(rule.increment),
        minimum: String(rule.sold_by === "case" ? rule.min_quantity / rule.increment : rule.min_quantity),
      }
    : { sold_by: "unit", increment: "1", minimum: "1" }

export const toQuantityRuleBody = (values: QuantityRuleFormValues): UpsertQuantityRule => {
  const increment = Number(values.increment)
  const minimum = Number(values.minimum)
  return {
    sold_by: values.sold_by,
    increment,
    min_quantity: values.sold_by === "case" ? minimum * increment : minimum,
  }
}

const whole = (value: string) => (/^\d+$/.test(value.trim()) ? Number(value) : null)

/** The rule the form currently describes, in units, or null while a field is empty or invalid. */
export const formRule = (values: QuantityRuleFormValues): RuleShape | null => {
  const increment = whole(values.increment)
  const minimum = whole(values.minimum)
  if (!increment || !minimum) {
    return null
  }
  if (values.sold_by === "case") {
    return { sold_by: "case", increment, min_quantity: minimum * increment }
  }
  return minimum % increment === 0 ? { sold_by: "unit", increment, min_quantity: minimum } : null
}

/** The minimum field's value after switching between units and cases, so the rule keeps its meaning. */
export const minimumAfterSwitch = (values: QuantityRuleFormValues, next: SoldBy): string => {
  const increment = whole(values.increment)
  const minimum = whole(values.minimum)
  if (!increment || !minimum || next === values.sold_by) {
    return values.minimum
  }
  return next === "case" ? String(Math.max(1, Math.floor(minimum / increment))) : String(minimum * increment)
}
