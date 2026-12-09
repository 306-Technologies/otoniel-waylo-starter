import { z } from "@medusajs/framework/zod"

export const CreateAccessRoleSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).nullable().optional(),
  permissions: z.array(z.string().min(1)).default([]),
})

export type CreateAccessRole = z.infer<typeof CreateAccessRoleSchema>
