import { z } from "@medusajs/framework/zod"
import { createFindParams } from "@medusajs/medusa/api/utils/validators"

export const ListCompanyOrdersQuerySchema = createFindParams({
  limit: 20,
  order: "-created_at",
})
  .omit({ fields: true, with_deleted: true })
  .extend({
    customer_id: z.string().optional(),
    created_after: z.iso.datetime({ offset: true }).optional(),
  })

export type ListCompanyOrdersQuery = z.infer<typeof ListCompanyOrdersQuerySchema>
