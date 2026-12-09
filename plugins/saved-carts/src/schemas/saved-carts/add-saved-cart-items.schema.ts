import { z } from "@medusajs/framework/zod"

export const AddSavedCartItemsSchema = z.strictObject({
  items: z
    .array(z.strictObject({ variant_id: z.string().min(1), quantity: z.number().int().min(1) }))
    .min(1)
    .max(200),
})

export type AddSavedCartItems = z.infer<typeof AddSavedCartItemsSchema>
