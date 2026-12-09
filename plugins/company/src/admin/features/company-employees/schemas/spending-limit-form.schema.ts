import { z } from "zod"
import type { SetSpendingLimit, SpendingPeriod } from "../types"

export const SPENDING_PERIODS: { value: SpendingPeriod; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
  { value: "none", label: "Never resets" },
]

export const DEFAULT_PERIOD = "default"

export const SpendingLimitFormSchema = z.object({
  currency_code: z.string().min(1, "Choose a currency"),
  amount: z
    .string()
    .trim()
    .min(1, "Enter an amount")
    .refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0, {
      message: "Enter an amount of 0 or more",
    }),
  period: z.enum([
    DEFAULT_PERIOD,
    "none",
    "daily",
    "weekly",
    "monthly",
    "quarterly",
    "yearly",
  ]),
})

export type SpendingLimitFormValues = z.infer<typeof SpendingLimitFormSchema>

export function toSpendingLimitBody(
  values: SpendingLimitFormValues
): SetSpendingLimit {
  return {
    amount: Number(values.amount),
    currency_code: values.currency_code,
    period: values.period === DEFAULT_PERIOD ? null : values.period,
  }
}

export function periodLabel(period: SpendingPeriod | null) {
  return period === null
    ? "Company default"
    : (SPENDING_PERIODS.find((p) => p.value === period)?.label ?? period)
}
