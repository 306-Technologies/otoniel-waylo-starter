import { z } from "@medusajs/framework/zod"
import { duplicates, SourceIdSchema, syncBatchSchema } from "./sync-batch.schema"

export const SyncInventoryLevelItemSchema = z
  .strictObject({
    source_id: SourceIdSchema,
    levels: z
      .array(
        z.strictObject({
          location_id: z.string().trim().min(1),
          stocked_quantity: z.number().int().min(0),
        }),
      )
      .min(1)
      .max(50),
  })
  .superRefine((item, ctx) => {
    const repeated = duplicates(item.levels.map(({ location_id }) => location_id))
    if (repeated.length) {
      ctx.addIssue({ code: "custom", path: ["levels"], message: `Each location appears once: ${repeated.join(", ")}` })
    }
  })

export const SyncInventoryLevelsSchema = syncBatchSchema(SyncInventoryLevelItemSchema)

export type SyncInventoryLevelItem = z.infer<typeof SyncInventoryLevelItemSchema>
export type SyncInventoryLevelsBody = z.infer<typeof SyncInventoryLevelsSchema>
