import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { verifyPkce } from "../../../mcp/auth/secrets"
import type { McpEndpoint } from "../../../modules/mcp-auth/types"
import { mcpAuthService } from "../../shared-steps/service"

export type ConsumeMcpAuthorizationCodeInput = {
  client_id: string
  code_hash: string
  code_verifier: string
  redirect_uri: string
  endpoint?: McpEndpoint
}

export type ConsumedMcpAuthorizationCode =
  | { valid: true; grant_id: string; endpoint: McpEndpoint }
  | { valid: false }

// The code is spent before it is checked, so a wrong verifier or redirect
// burns it: a stolen code gets one try. A spent code coming back means it
// leaked, so its grant is revoked (OAuth 2.1 4.1.3).
export const consumeMcpAuthorizationCodeStep = createStep(
  "consume-mcp-authorization-code",
  async (input: ConsumeMcpAuthorizationCodeInput, { container }) => {
    const service = mcpAuthService(container)
    const code = await service.consumeAuthorizationCode(input.code_hash)
    if (!code) {
      const replayedGrant = await service.findSpentAuthorizationCode(input.code_hash)
      if (replayedGrant) {
        await service.updateMcpGrants({
          selector: { id: replayedGrant, revoked_at: null },
          data: { revoked_at: new Date() },
        })
      }
      return new StepResponse<ConsumedMcpAuthorizationCode, string>({ valid: false }, "")
    }

    const [grant] = await service.listMcpGrants(
      { id: code.grant_id },
      { select: ["id", "client_id", "endpoint", "revoked_at"] }
    )
    const valid =
      !!grant &&
      !grant.revoked_at &&
      grant.client_id === input.client_id &&
      code.redirect_uri === input.redirect_uri &&
      (!input.endpoint || grant.endpoint === input.endpoint) &&
      verifyPkce(input.code_verifier, code.code_challenge)

    return new StepResponse<ConsumedMcpAuthorizationCode, string>(
      valid ? { valid: true, grant_id: grant.id, endpoint: grant.endpoint } : { valid: false },
      code.id
    )
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await mcpAuthService(container).updateMcpAuthorizationCodes({ id, used_at: null })
  }
)
