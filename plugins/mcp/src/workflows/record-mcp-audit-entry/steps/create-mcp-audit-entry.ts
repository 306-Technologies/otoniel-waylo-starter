import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { McpActorType, McpEndpoint } from "../../../modules/mcp-auth/types"
import { mcpAuthService } from "../../shared-steps/service"

export type CreateMcpAuditEntryInput = {
  actor_type: McpActorType | "api-key"
  actor_id: string
  client_id: string | null
  endpoint: McpEndpoint
  tool: string
  method: string | null
  path: string | null
  status: number | null
  refusal_code: string | null
}

export const createMcpAuditEntryStep = createStep(
  "create-mcp-audit-entry",
  async (input: CreateMcpAuditEntryInput, { container }) => {
    const entry = await mcpAuthService(container).createMcpAuditEntries(input)
    return new StepResponse(undefined, entry.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await mcpAuthService(container).deleteMcpAuditEntries(id)
  }
)
