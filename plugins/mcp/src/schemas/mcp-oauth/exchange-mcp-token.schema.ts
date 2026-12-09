import { z } from "@medusajs/framework/zod"

const Common = {
  client_id: z.string().min(1).max(100),
  resource: z.string().max(2000).optional(),
  scope: z.string().max(200).optional(),
}

export const ExchangeMcpTokenSchema = z.discriminatedUnion("grant_type", [
  z.object({
    grant_type: z.literal("authorization_code"),
    code: z.string().min(1).max(200),
    code_verifier: z.string().min(1).max(200),
    redirect_uri: z.string().min(1).max(2000),
    ...Common,
  }),
  z.object({
    grant_type: z.literal("refresh_token"),
    refresh_token: z.string().min(1).max(200),
    ...Common,
  }),
])

export type ExchangeMcpToken = z.infer<typeof ExchangeMcpTokenSchema>
