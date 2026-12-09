import { z } from "@medusajs/framework/zod"

export const CopySavedCartSchema = z.strictObject({
  cart_id: z.string().min(1),
})

export type CopySavedCart = z.infer<typeof CopySavedCartSchema>
