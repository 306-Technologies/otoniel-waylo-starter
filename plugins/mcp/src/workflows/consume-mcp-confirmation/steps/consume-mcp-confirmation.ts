import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { mcpAuthService } from "../../shared-steps/service"

export type ConsumeMcpConfirmationInput = {
  token_hash: string
  actor_type: string
  actor_id: string
  call_hash: string
}

// Spent whether or not it matches, so a token tried on another call or by
// another person can't be used again.
export const consumeMcpConfirmationStep = createStep(
  "consume-mcp-confirmation",
  async (input: ConsumeMcpConfirmationInput, { container }) => {
    const confirmation = await mcpAuthService(container).consumeConfirmation(input.token_hash)
    return new StepResponse(
      !!confirmation &&
        confirmation.actor_type === input.actor_type &&
        confirmation.actor_id === input.actor_id &&
        confirmation.call_hash === input.call_hash
    )
  }
)
