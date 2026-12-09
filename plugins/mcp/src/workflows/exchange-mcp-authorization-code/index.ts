import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createMcpTokensStep } from "../shared-steps/create-mcp-tokens"
import {
  type ConsumeMcpAuthorizationCodeInput,
  consumeMcpAuthorizationCodeStep,
} from "./steps/consume-mcp-authorization-code"

export type ExchangeMcpAuthorizationCodeInput = ConsumeMcpAuthorizationCodeInput & {
  access_token_hash: string
  access_expires_at: Date
  refresh_token_hash: string
  refresh_expires_at: Date
}

// Authorization code grant with PKCE: a valid code becomes an access and a
// refresh token; an invalid one issues nothing.
export const exchangeMcpAuthorizationCodeWorkflow = createWorkflow(
  "exchange-mcp-authorization-code",
  function (input: ExchangeMcpAuthorizationCodeInput) {
    const consumeInput = transform({ input }, ({ input }) => ({
      client_id: input.client_id,
      code_hash: input.code_hash,
      code_verifier: input.code_verifier,
      redirect_uri: input.redirect_uri,
      endpoint: input.endpoint,
    }))
    const consumed = consumeMcpAuthorizationCodeStep(consumeInput)

    when("code-is-valid", { consumed }, ({ consumed }) => consumed.valid).then(() => {
      const tokensInput = transform({ input, consumed }, ({ input, consumed }) => ({
        grant_id: consumed.valid ? consumed.grant_id : "",
        access_token_hash: input.access_token_hash,
        access_expires_at: input.access_expires_at,
        refresh_token_hash: input.refresh_token_hash,
        refresh_expires_at: input.refresh_expires_at,
      }))
      createMcpTokensStep(tokensInput)
    })

    return new WorkflowResponse(consumed)
  }
)
