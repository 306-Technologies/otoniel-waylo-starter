import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { z } from "@medusajs/framework/zod"

export const AdminListProductAttributesQuerySchema = createFindParams({ limit: 50 }).extend({
  q: z.string().trim().max(100).optional(),
  is_filterable: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
})

export type AdminListProductAttributesQuery = z.infer<typeof AdminListProductAttributesQuerySchema>

export const StoreListProductAttributesQuerySchema = createFindParams({ limit: 100 })

export type StoreListProductAttributesQuery = z.infer<typeof StoreListProductAttributesQuerySchema>
