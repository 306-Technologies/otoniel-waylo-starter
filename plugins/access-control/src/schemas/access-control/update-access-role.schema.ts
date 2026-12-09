import { z } from "@medusajs/framework/zod"

export const UpdateAccessRoleSchema = z.strictObject({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  permissions: z.array(z.string().min(1)).optional(),
})

export type UpdateAccessRole = z.infer<typeof UpdateAccessRoleSchema>
