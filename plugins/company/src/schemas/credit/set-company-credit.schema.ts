import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { CurrencyCodeSchema } from "../spending"

export const SetCompanyCreditSchema = z.strictObject({
  status: z.enum(["active", "on_hold"]),
  terms_days: z.number().int().min(0).max(365),
  credit_limit: z.number().min(0).nullable().optional(),
  currency_code: CurrencyCodeSchema.optional(),
}) satisfies z.ZodType<AdminApiComponents["schemas"]["SetCompanyCredit"]>

export type SetCompanyCredit = z.infer<typeof SetCompanyCreditSchema>
