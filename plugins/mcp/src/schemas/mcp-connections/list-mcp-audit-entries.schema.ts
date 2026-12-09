import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { z } from "@medusajs/framework/zod"

export const ListMcpAuditEntriesQuerySchema = createFindParams({ limit: 20 }).extend({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  actor_id: z.string().max(100).optional(),
  created_after: z.coerce.date().optional(),
  created_before: z.coerce.date().optional(),
})

export type ListMcpAuditEntriesQuery = z.infer<typeof ListMcpAuditEntriesQuerySchema>
