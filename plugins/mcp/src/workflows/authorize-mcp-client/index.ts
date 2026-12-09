import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createMcpAuthorizationCodeStep } from "./steps/create-mcp-authorization-code"
import { type CreateMcpGrantInput, createMcpGrantStep } from "./steps/create-mcp-grant"

export type AuthorizeMcpClientInput = CreateMcpGrantInput & {
  code_hash: string
  code_challenge: string
  redirect_uri: string
  expires_at: Date
}

// A person consented on the sign-in page: their grant to the client, and the
// one-time code the client exchanges for tokens.
export const authorizeMcpClientWorkflow = createWorkflow(
  "authorize-mcp-client",
  function (input: AuthorizeMcpClientInput) {
    const grantInput = transform({ input }, ({ input }) => ({
      client_id: input.client_id,
      actor_type: input.actor_type,
      actor_id: input.actor_id,
      auth_identity_id: input.auth_identity_id,
      endpoint: input.endpoint,
    }))
    const grant = createMcpGrantStep(grantInput)
    const codeInput = transform({ input, grant }, ({ input, grant }) => ({
      grant_id: grant.id,
      code_hash: input.code_hash,
      code_challenge: input.code_challenge,
      redirect_uri: input.redirect_uri,
      expires_at: input.expires_at,
    }))
    createMcpAuthorizationCodeStep(codeInput)
    return new WorkflowResponse(grant)
  }
)
