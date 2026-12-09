import { z } from "@medusajs/framework/zod"

export const OperationSchema = z.object({
  api: z.enum(["admin", "store"]),
  source: z.enum(["core", "waylo"]),
  method: z.enum(["GET", "POST", "DELETE"]),
  path: z.string(),
  operation_id: z.string(),
  summary: z.string(),
  description: z.string().optional(),
  tags: z.array(z.string()),
  path_params: z.array(z.string()),
  query_params: z.array(z.string()),
  body_fields: z.array(z.string()),
})

export type Operation = z.infer<typeof OperationSchema>
