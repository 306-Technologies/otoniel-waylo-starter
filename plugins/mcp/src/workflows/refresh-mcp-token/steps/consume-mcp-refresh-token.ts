import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { McpEndpoint } from "../../../modules/mcp-auth/types"
import { mcpAuthService } from "../../shared-steps/service"

export type ConsumeMcpRefreshTokenInput = {
  client_id: string
  refresh_token_hash: string
  endpoint?: McpEndpoint
}

export type ConsumedMcpRefreshToken =
  | { status: "valid"; grant_id: string; endpoint: McpEndpoint }
  | { status: "reused"; grant_id: string }
  | { status: "invalid" }

// Refresh tokens rotate: each works once. A spent one coming back means it
// leaked, so the caller revokes the whole grant.
export const consumeMcpRefreshTokenStep = createStep(
  "consume-mcp-refresh-token",
  async (input: ConsumeMcpRefreshTokenInput, { container }) => {
    const service = mcpAuthService(container)
    const consumed = await service.consumeRefreshToken(input.refresh_token_hash)
    if (consumed.status === "invalid") {
      return new StepResponse<ConsumedMcpRefreshToken, string>({ status: "invalid" }, "")
    }

    const [grant] = await service.listMcpGrants(
      { id: consumed.grant_id },
      { select: ["id", "client_id", "endpoint", "revoked_at"] }
    )
    if (!grant || grant.client_id !== input.client_id) {
      return new StepResponse<ConsumedMcpRefreshToken, string>(
        { status: "invalid" },
        consumed.status === "valid" ? consumed.id : ""
      )
    }
    if (consumed.status === "reused") {
      return new StepResponse<ConsumedMcpRefreshToken, string>(
        { status: "reused", grant_id: grant.id },
        ""
      )
    }
    if (grant.revoked_at || (input.endpoint && grant.endpoint !== input.endpoint)) {
      return new StepResponse<ConsumedMcpRefreshToken, string>(
        { status: "invalid" },
        consumed.id
      )
    }
    return new StepResponse<ConsumedMcpRefreshToken, string>(
      { status: "valid", grant_id: grant.id, endpoint: grant.endpoint },
      consumed.id
    )
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await mcpAuthService(container).updateMcpTokens({ id, used_at: null })
  }
)
