import { z } from "@medusajs/framework/zod"
import { CurrencyCodeSchema } from "./set-spending-limit.schema"

export const GetSpendingQuerySchema = z.strictObject({
  currency_code: CurrencyCodeSchema.optional(),
})

export type GetSpendingQuery = z.infer<typeof GetSpendingQuerySchema>
