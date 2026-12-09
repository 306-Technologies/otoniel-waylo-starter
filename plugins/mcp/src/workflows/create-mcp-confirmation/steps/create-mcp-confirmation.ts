import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { mcpAuthService } from "../../shared-steps/service"

export type CreateMcpConfirmationInput = {
  token_hash: string
  actor_type: string
  actor_id: string
  call_hash: string
  expires_at: Date
}

export const createMcpConfirmationStep = createStep(
  "create-mcp-confirmation",
  async (input: CreateMcpConfirmationInput, { container }) => {
    const confirmation = await mcpAuthService(container).createMcpConfirmations(input)
    return new StepResponse(undefined, confirmation.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await mcpAuthService(container).deleteMcpConfirmations(id)
  }
)
