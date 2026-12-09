import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { mcpAuthService } from "./service"

export type CreateMcpTokensInput = {
  grant_id: string
  access_token_hash: string
  access_expires_at: Date
  refresh_token_hash: string
  refresh_expires_at: Date
}

// Only hashes reach the workflow: the raw tokens stay in the route that
// returns them.
export const createMcpTokensStep = createStep(
  "create-mcp-tokens",
  async (input: CreateMcpTokensInput, { container }) => {
    const service = mcpAuthService(container)
    const tokens = await service.createMcpTokens([
      {
        grant_id: input.grant_id,
        type: "access",
        token_hash: input.access_token_hash,
        expires_at: input.access_expires_at,
      },
      {
        grant_id: input.grant_id,
        type: "refresh",
        token_hash: input.refresh_token_hash,
        expires_at: input.refresh_expires_at,
      },
    ])
    return new StepResponse(
      undefined,
      tokens.map((token) => token.id)
    )
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }
    await mcpAuthService(container).deleteMcpTokens(ids)
  }
)
