import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { mcpAuthService } from "../../shared-steps/service"

export type CreateMcpAuthorizationCodeInput = {
  grant_id: string
  code_hash: string
  code_challenge: string
  redirect_uri: string
  expires_at: Date
}

export const createMcpAuthorizationCodeStep = createStep(
  "create-mcp-authorization-code",
  async (input: CreateMcpAuthorizationCodeInput, { container }) => {
    const code = await mcpAuthService(container).createMcpAuthorizationCodes(input)
    return new StepResponse(undefined, code.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await mcpAuthService(container).deleteMcpAuthorizationCodes(id)
  }
)
