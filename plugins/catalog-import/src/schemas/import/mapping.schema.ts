import { z } from "@medusajs/framework/zod"

export const MappingSchema = z.record(
  z.string(),
  z.union([z.string().min(1), z.array(z.string().min(1)).min(1), z.null()]),
)
