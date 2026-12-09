import { z } from "@medusajs/framework/zod"
import { MappingSchema } from "./mapping.schema"

export const UpdateImportMappingSchema = z.object({ mapping: MappingSchema })

export type UpdateImportMapping = z.infer<typeof UpdateImportMappingSchema>
