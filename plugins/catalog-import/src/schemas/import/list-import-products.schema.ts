import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { z } from "@medusajs/framework/zod"

const ACTION = z.enum(["create", "update", "skip", "error"])
const OUTCOME = z.enum(["pending", "created", "updated", "skipped", "failed"])

export const ListImportProductsQuerySchema = createFindParams({ limit: 50 })
  .omit({ fields: true, with_deleted: true })
  .extend({
    limit: z.coerce.number().int().min(1).max(200).default(50),
    action: z.union([ACTION, z.array(ACTION)]).optional(),
    outcome: z.union([OUTCOME, z.array(OUTCOME)]).optional(),
  })

export type ListImportProductsQuery = z.infer<typeof ListImportProductsQuerySchema>
