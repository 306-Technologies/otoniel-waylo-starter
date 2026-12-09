import { z } from "@medusajs/framework/zod"

export const MAX_CSV_LENGTH = 1_000_000

export const LookupCsvSchema = z.strictObject({
  cart_id: z.string().min(1),
  csv: z.string().min(1).max(MAX_CSV_LENGTH),
})

export type LookupCsv = z.infer<typeof LookupCsvSchema>
