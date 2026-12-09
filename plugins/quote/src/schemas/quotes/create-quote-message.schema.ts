import { z } from "@medusajs/framework/zod"

export const CreateQuoteMessageSchema = z.strictObject({
  text: z.string().min(1).max(2000),
  item_id: z.string().nullish(),
})

export type CreateQuoteMessage = z.infer<typeof CreateQuoteMessageSchema>
