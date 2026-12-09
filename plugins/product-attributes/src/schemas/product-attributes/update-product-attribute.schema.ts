import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { AttributeUnitSchema } from "./create-product-attribute.schema"

export const AdminUpdateProductAttributeSchema = z.strictObject({
  label: z.string().trim().min(1).max(100).optional(),
  unit: AttributeUnitSchema.optional(),
  is_filterable: z.boolean().optional(),
  is_visible: z.boolean().optional(),
  rank: z.number().int().min(0).max(10000).optional(),
}) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminUpdateProductAttribute"]>

export type AdminUpdateProductAttribute = z.infer<typeof AdminUpdateProductAttributeSchema>
