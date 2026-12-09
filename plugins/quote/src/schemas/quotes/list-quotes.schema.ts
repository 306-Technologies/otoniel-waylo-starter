import {
  createFindParams,
  createOperatorMap,
} from "@medusajs/medusa/api/utils/validators"
import { z } from "@medusajs/framework/zod"
import type { QuoteStatus } from "@waylo-commerce/types"

export const QuoteStatusSchema = z.enum([
  "pending_merchant",
  "pending_customer",
  "accepted",
  "customer_rejected",
  "merchant_rejected",
  "expired",
] satisfies QuoteStatus[])

const idFilter = z
  .union([z.string(), z.array(z.string()), createOperatorMap()])
  .optional()

// The starter's list filters, with status limited to real statuses.
export const ListQuotesQuerySchema = createFindParams({
  limit: 15,
  offset: 0,
}).extend({
  id: idFilter,
  draft_order_id: idFilter,
  status: z.union([QuoteStatusSchema, z.array(QuoteStatusSchema)]).optional(),
  created_at: createOperatorMap().optional(),
  updated_at: createOperatorMap().optional(),
})

export type ListQuotesQuery = z.infer<typeof ListQuotesQuerySchema>
