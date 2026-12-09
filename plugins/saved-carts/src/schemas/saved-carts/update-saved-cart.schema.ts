import { z } from "@medusajs/framework/zod"

export const UpdateSavedCartSchema = z.strictObject({
  name: z.string().trim().min(1).max(120).optional(),
  shared: z.boolean().optional(),
})

export type UpdateSavedCart = z.infer<typeof UpdateSavedCartSchema>
