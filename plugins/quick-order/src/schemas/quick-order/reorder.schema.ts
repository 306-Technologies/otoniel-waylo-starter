import { z } from "@medusajs/framework/zod"

export const ReorderSchema = z.strictObject({
  cart_id: z.string().min(1),
})

export type Reorder = z.infer<typeof ReorderSchema>
