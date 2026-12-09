import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"

export const SpendingPeriodSchema = z.enum([
  "none",
  "daily",
  "weekly",
  "monthly",
  "quarterly",
  "yearly",
])

export const CurrencyCodeSchema = z.string().regex(/^[a-zA-Z]{3}$/)

export const SetSpendingLimitSchema = z.strictObject({
  amount: z.number().min(0),
  currency_code: CurrencyCodeSchema,
  period: SpendingPeriodSchema.nullable().optional(),
}) satisfies z.ZodType<AdminApiComponents["schemas"]["SetSpendingLimit"]>

export type SetSpendingLimit = z.infer<typeof SetSpendingLimitSchema>
