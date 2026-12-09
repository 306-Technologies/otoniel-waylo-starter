import { z } from "@medusajs/framework/zod"

export const CreateSavedCartSchema = z.strictObject({
  cart_id: z.string().min(1),
  name: z.string().trim().min(1).max(120),
})

export type CreateSavedCart = z.infer<typeof CreateSavedCartSchema>
