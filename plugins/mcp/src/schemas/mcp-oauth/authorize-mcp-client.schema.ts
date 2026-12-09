import { z } from "@medusajs/framework/zod"

export const McpAuthorizationRequestSchema = z.object({
  response_type: z.literal("code"),
  client_id: z.string().min(1).max(100),
  redirect_uri: z.string().min(1).max(2000),
  code_challenge: z.string().regex(/^[A-Za-z0-9_-]{43}$/, "code_challenge must be an S256 challenge"),
  code_challenge_method: z.literal("S256"),
  resource: z.string().min(1).max(2000),
  state: z.string().max(1000).optional(),
  scope: z.string().max(200).optional(),
})

export type McpAuthorizationRequest = z.infer<typeof McpAuthorizationRequestSchema>

export const AuthorizeMcpClientSchema = McpAuthorizationRequestSchema.extend({
  decision: z.enum(["approve", "deny"]),
})

export type AuthorizeMcpClient = z.infer<typeof AuthorizeMcpClientSchema>
