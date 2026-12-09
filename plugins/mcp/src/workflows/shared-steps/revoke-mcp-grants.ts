import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { mcpAuthService } from "./service"

export type RevokeMcpGrantsInput = {
  ids: string[]
  // When given, only this person's grants: anything else is not found.
  actor?: { type: "user" | "customer"; id: string }
}

export const revokeMcpGrantsStep = createStep(
  "revoke-mcp-grants",
  async (input: RevokeMcpGrantsInput, { container }) => {
    const service = mcpAuthService(container)
    const grants = await service.listMcpGrants(
      {
        id: input.ids,
        ...(input.actor ? { actor_type: input.actor.type, actor_id: input.actor.id } : {}),
      },
      { select: ["id", "revoked_at"] }
    )
    if (input.actor && grants.length !== new Set(input.ids).size) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "MCP connection not found")
    }

    const active = grants.filter((grant) => !grant.revoked_at).map((grant) => grant.id)
    if (active.length) {
      await service.updateMcpGrants({ selector: { id: active }, data: { revoked_at: new Date() } })
    }
    return new StepResponse(undefined, active)
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }
    await mcpAuthService(container).updateMcpGrants({
      selector: { id: ids },
      data: { revoked_at: null },
    })
  }
)
