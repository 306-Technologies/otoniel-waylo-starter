import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { z } from "@medusajs/framework/zod"
import { PLATFORMS } from "./create-import.schema"

const PLATFORM = z.enum(PLATFORMS)

export const ListImportsQuerySchema = createFindParams({ limit: 20 })
  .omit({ fields: true, with_deleted: true })
  .extend({
    limit: z.coerce.number().int().min(1).max(100).default(20),
    platform: z.union([PLATFORM, z.array(PLATFORM)]).optional(),
  })

export type ListImportsQuery = z.infer<typeof ListImportsQuerySchema>
