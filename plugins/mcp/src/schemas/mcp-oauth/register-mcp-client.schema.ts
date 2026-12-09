import { z } from "@medusajs/framework/zod"
import { isAllowedRedirectUri } from "../../mcp/auth/oauth"

// RFC 7591. Unknown metadata (logo_uri, scope, ...) is accepted and ignored.
export const RegisterMcpClientSchema = z.object({
  redirect_uris: z
    .array(z.string().refine(isAllowedRedirectUri, "Redirect URIs must use https, or http on localhost"))
    .min(1)
    .max(10),
  client_name: z.string().trim().min(1).max(200).optional(),
  token_endpoint_auth_method: z.literal("none").optional(),
  grant_types: z.array(z.enum(["authorization_code", "refresh_token"])).optional(),
  response_types: z.array(z.literal("code")).optional(),
})

export type RegisterMcpClient = z.infer<typeof RegisterMcpClientSchema>
