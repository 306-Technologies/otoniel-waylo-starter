import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { mcpAuthService } from "../../shared-steps/service"

export type CreateMcpClientInput = {
  client_name: string
  redirect_uris: string[]
}

export const createMcpClientStep = createStep(
  "create-mcp-client",
  async (input: CreateMcpClientInput, { container }) => {
    const client = await mcpAuthService(container).createMcpClients(input)
    return new StepResponse(
      { id: client.id, client_name: client.client_name, redirect_uris: input.redirect_uris },
      client.id
    )
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await mcpAuthService(container).deleteMcpClients(id)
  }
)
