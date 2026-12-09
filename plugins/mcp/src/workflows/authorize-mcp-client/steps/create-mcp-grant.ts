import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { McpActorType, McpEndpoint } from "../../../modules/mcp-auth/types"
import { mcpAuthService } from "../../shared-steps/service"

export type CreateMcpGrantInput = {
  client_id: string
  actor_type: McpActorType
  actor_id: string
  auth_identity_id: string
  endpoint: McpEndpoint
}

export const createMcpGrantStep = createStep(
  "create-mcp-grant",
  async (input: CreateMcpGrantInput, { container }) => {
    const grant = await mcpAuthService(container).createMcpGrants(input)
    return new StepResponse({ id: grant.id }, grant.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await mcpAuthService(container).deleteMcpGrants(id)
  }
)
