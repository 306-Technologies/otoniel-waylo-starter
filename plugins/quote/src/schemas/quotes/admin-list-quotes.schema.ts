import type { z } from "@medusajs/framework/zod"
import { ListQuotesQuerySchema } from "./list-quotes.schema"

export const AdminListQuotesQuerySchema = ListQuotesQuerySchema.extend({
  company_id: ListQuotesQuerySchema.shape.id,
  customer_id: ListQuotesQuerySchema.shape.id,
})

export type AdminListQuotesQuery = z.infer<typeof AdminListQuotesQuerySchema>
