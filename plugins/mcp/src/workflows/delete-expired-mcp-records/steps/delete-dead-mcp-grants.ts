import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { mcpAuthService } from "../../shared-steps/service"

// Connections that were revoked, or whose tokens have all expired and been
// deleted, and then registered clients nobody connected with. Runs after the
// expired credentials are gone. Deleting can't be undone, so there is no
// compensation.
export const deleteDeadMcpGrantsStep = createStep(
  "delete-dead-mcp-grants",
  async (before: Date, { container }) => {
    const service = mcpAuthService(container)
    const grants = await service.listMcpGrants(
      { created_at: { $lt: before } },
      { select: ["id", "revoked_at"] }
    )
    const ids = grants.map((grant) => grant.id)
    const live = ids.length
      ? new Set(
          (await service.listMcpTokens({ grant_id: ids }, { select: ["grant_id"] })).map(
            (token) => token.grant_id
          )
        )
      : new Set<string>()
    const dead = grants.filter((grant) => grant.revoked_at || !live.has(grant.id)).map((grant) => grant.id)
    if (dead.length) {
      const leftover = await service.listMcpTokens({ grant_id: dead }, { select: ["id"] })
      await service.deleteMcpTokens(leftover.map((token) => token.id))
      await service.deleteMcpGrants(dead)
    }

    const clients = await service.listMcpClients({ created_at: { $lt: before } }, { select: ["id"] })
    const used = clients.length
      ? new Set(
          (
            await service.listMcpGrants(
              { client_id: clients.map((client) => client.id) },
              { select: ["client_id"] }
            )
          ).map((grant) => grant.client_id)
        )
      : new Set<string>()
    const unused = clients.filter((client) => !used.has(client.id)).map((client) => client.id)
    if (unused.length) {
      await service.deleteMcpClients(unused)
    }

    return new StepResponse(dead.length + unused.length)
  }
)
