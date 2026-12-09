import { z } from "@medusajs/framework/zod"

export const SetUserAccessRolesSchema = z.strictObject({
  role_ids: z.array(z.string().min(1)).max(20),
})

export type SetUserAccessRoles = z.infer<typeof SetUserAccessRolesSchema>
