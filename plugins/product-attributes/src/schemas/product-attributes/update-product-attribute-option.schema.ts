import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"

export const AdminUpdateProductAttributeOptionSchema = z.strictObject({
  value: z.string().trim().min(1).max(200).optional(),
  rank: z.number().int().min(0).max(10000).optional(),
}) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminUpdateProductAttributeOption"]>

export type AdminUpdateProductAttributeOption = z.infer<typeof AdminUpdateProductAttributeOptionSchema>
