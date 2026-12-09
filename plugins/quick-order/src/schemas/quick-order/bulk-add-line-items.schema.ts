import { z } from "@medusajs/framework/zod"

export const MAX_BULK_ITEMS = 200

export const BulkAddLineItemsSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        variant_id: z.string().min(1),
        quantity: z.number().int().min(1),
      })
    )
    .min(1)
    .max(MAX_BULK_ITEMS),
})

export type BulkAddLineItems = z.infer<typeof BulkAddLineItemsSchema>
