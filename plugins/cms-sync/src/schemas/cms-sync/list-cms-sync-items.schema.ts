import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { z } from "@medusajs/framework/zod"

const STATUS = z.enum(["pending", "retrying", "synced", "failed"])

export const ListCmsSyncItemsQuerySchema = createFindParams({ limit: 20 })
  .omit({ fields: true, with_deleted: true })
  .extend({
    // Core list routes have no maximum; this one does, so one request can't read the whole table.
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.union([STATUS, z.array(STATUS)]).optional(),
  })

export type ListCmsSyncItemsQuery = z.infer<typeof ListCmsSyncItemsQuerySchema>
