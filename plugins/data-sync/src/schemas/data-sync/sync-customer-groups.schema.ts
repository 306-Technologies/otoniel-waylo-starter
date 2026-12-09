import { z } from "@medusajs/framework/zod"
import { SourceIdSchema, syncBatchSchema } from "./sync-batch.schema"

export const SyncCustomerGroupItemSchema = z.strictObject({
  source_id: SourceIdSchema,
  name: z.string().trim().min(1).max(255),
})

export const SyncCustomerGroupsSchema = syncBatchSchema(SyncCustomerGroupItemSchema)

export type SyncCustomerGroupItem = z.infer<typeof SyncCustomerGroupItemSchema>
export type SyncCustomerGroupsBody = z.infer<typeof SyncCustomerGroupsSchema>
