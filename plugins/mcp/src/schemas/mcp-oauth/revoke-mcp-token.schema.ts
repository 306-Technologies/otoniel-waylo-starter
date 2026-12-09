import { z } from "@medusajs/framework/zod"

export const RevokeMcpTokenSchema = z.object({
  token: z.string().min(1).max(200),
  token_type_hint: z.enum(["access_token", "refresh_token"]).optional(),
  client_id: z.string().min(1).max(100),
})

export type RevokeMcpToken = z.infer<typeof RevokeMcpTokenSchema>
