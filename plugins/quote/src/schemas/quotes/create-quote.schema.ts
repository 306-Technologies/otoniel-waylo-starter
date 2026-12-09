import { z } from "@medusajs/framework/zod"

export const CreateQuoteSchema = z.strictObject({
  cart_id: z.string().min(1),
  message: z.string().min(1).max(2000).optional(),
})

export type CreateQuote = z.infer<typeof CreateQuoteSchema>
