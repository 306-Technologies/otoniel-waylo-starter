import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { mcpAuthService } from "../../shared-steps/service"

// Codes, tokens and confirmations that can no longer be used, and rate
// counters from past windows. Deleting can't be undone, so there is no
// compensation.
export const deleteExpiredMcpCredentialsStep = createStep(
  "delete-expired-mcp-credentials",
  async (before: Date, { container }) => {
    const service = mcpAuthService(container)
    const expired = { expires_at: { $lt: before } }
    const [codes, tokens, confirmations, counters] = await Promise.all([
      service.listMcpAuthorizationCodes(expired, { select: ["id"] }),
      service.listMcpTokens(expired, { select: ["id"] }),
      service.listMcpConfirmations(expired, { select: ["id"] }),
      service.listMcpRateCounters({ window_start: { $lt: before } }, { select: ["id"] }),
    ])
    await Promise.all([
      service.deleteMcpAuthorizationCodes(codes.map((code) => code.id)),
      service.deleteMcpTokens(tokens.map((token) => token.id)),
      service.deleteMcpConfirmations(confirmations.map((confirmation) => confirmation.id)),
      service.deleteMcpRateCounters(counters.map((counter) => counter.id)),
    ])
    return new StepResponse(codes.length + tokens.length + confirmations.length + counters.length)
  }
)
