import { z } from "zod"
import type { CompanyCreditStatus, SetCompanyCredit } from "../types"

export const CREDIT_STATUSES: { value: CompanyCreditStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "on_hold", label: "On hold" },
]

export const CREDIT_TERMS = [14, 30, 60]

export const CreditFormSchema = z.object({
  status: z.enum(["active", "on_hold"]),
  terms_days: z.string().min(1, "Choose the terms"),
  credit_limit: z
    .string()
    .trim()
    .min(1, "Enter a credit limit")
    .refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0, {
      message: "Enter a limit of 0 or more",
    }),
  currency_code: z.string().min(1, "Choose a currency"),
})

export type CreditFormValues = z.infer<typeof CreditFormSchema>

export function toCreditBody(values: CreditFormValues): SetCompanyCredit {
  return {
    status: values.status,
    terms_days: Number(values.terms_days),
    credit_limit: Number(values.credit_limit),
    currency_code: values.currency_code,
  }
}

// Keeps terms set through the API selectable, so saving doesn't change them.
export function termsOptions(current: number | undefined): number[] {
  return current === undefined || CREDIT_TERMS.includes(current)
    ? CREDIT_TERMS
    : [...CREDIT_TERMS, current].sort((a, b) => a - b)
}

export function creditStatusLabel(status: CompanyCreditStatus) {
  return CREDIT_STATUSES.find((s) => s.value === status)?.label ?? status
}
