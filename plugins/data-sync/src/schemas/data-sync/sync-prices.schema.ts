import { z } from "@medusajs/framework/zod"
import { duplicates, SourceIdSchema, syncBatchSchema } from "./sync-batch.schema"

export const SyncPriceItemSchema = z
  .strictObject({
    source_id: SourceIdSchema,
    prices: z
      .array(
        z.strictObject({
          currency_code: z
            .string()
            .trim()
            .regex(/^[a-zA-Z]{3}$/, "currency_code is a three-letter ISO 4217 code")
            .transform((code) => code.toLowerCase()),
          amount: z.number().min(0),
        }),
      )
      .min(1)
      .max(50),
  })
  .superRefine((item, ctx) => {
    const repeated = duplicates(item.prices.map(({ currency_code }) => currency_code))
    if (repeated.length) {
      ctx.addIssue({ code: "custom", path: ["prices"], message: `Each currency appears once: ${repeated.join(", ")}` })
    }
  })

export const SyncPricesSchema = syncBatchSchema(SyncPriceItemSchema)

export type SyncPriceItem = z.infer<typeof SyncPriceItemSchema>
export type SyncPricesBody = z.infer<typeof SyncPricesSchema>
