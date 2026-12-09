import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { z } from "@medusajs/framework/zod"

export const AdminListTaxRulesQuerySchema = createFindParams({ limit: 50 }).extend({
  tax_region_id: z.string().min(1).max(100).optional(),
})

export type AdminListTaxRulesQuery = z.infer<typeof AdminListTaxRulesQuerySchema>
