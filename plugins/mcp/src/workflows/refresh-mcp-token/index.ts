import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createMcpTokensStep } from "../shared-steps/create-mcp-tokens"
import { revokeMcpGrantsStep } from "../shared-steps/revoke-mcp-grants"
import {
  type ConsumeMcpRefreshTokenInput,
  consumeMcpRefreshTokenStep,
} from "./steps/consume-mcp-refresh-token"

export type RefreshMcpTokenInput = ConsumeMcpRefreshTokenInput & {
  access_token_hash: string
  access_expires_at: Date
  new_refresh_token_hash: string
  refresh_expires_at: Date
}

// Rotates a refresh token. A reused one revokes the grant it belongs to, so
// both the thief and the client must sign in again.
export const refreshMcpTokenWorkflow = createWorkflow(
  "refresh-mcp-token",
  function (input: RefreshMcpTokenInput) {
    const consumeInput = transform({ input }, ({ input }) => ({
      client_id: input.client_id,
      refresh_token_hash: input.refresh_token_hash,
      endpoint: input.endpoint,
    }))
    const consumed = consumeMcpRefreshTokenStep(consumeInput)

    when("refresh-token-is-valid", { consumed }, ({ consumed }) => consumed.status === "valid").then(
      () => {
        const tokensInput = transform({ input, consumed }, ({ input, consumed }) => ({
          grant_id: consumed.status === "valid" ? consumed.grant_id : "",
          access_token_hash: input.access_token_hash,
          access_expires_at: input.access_expires_at,
          refresh_token_hash: input.new_refresh_token_hash,
          refresh_expires_at: input.refresh_expires_at,
        }))
        createMcpTokensStep(tokensInput)
      }
    )

    when("refresh-token-was-reused", { consumed }, ({ consumed }) => consumed.status === "reused").then(
      () => {
        const revokeInput = transform({ consumed }, ({ consumed }) => ({
          ids: consumed.status === "reused" ? [consumed.grant_id] : [],
        }))
        revokeMcpGrantsStep(revokeInput)
      }
    )

    return new WorkflowResponse(consumed)
  }
)
