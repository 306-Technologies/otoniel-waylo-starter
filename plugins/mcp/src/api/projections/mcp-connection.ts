import type { MedusaContainer } from "@medusajs/framework/types"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { MCP_AUTH_MODULE } from "../../modules/mcp-auth"
import type McpAuthModuleService from "../../modules/mcp-auth/service"
import type { McpActorType } from "../../modules/mcp-auth/types"

export type McpConnection = AdminApiComponents["schemas"]["McpConnection"]

// Active connections only: a revoked grant is gone from every list.
export async function listMcpConnections(
  container: MedusaContainer,
  filters: { actor?: { type: McpActorType; id: string }; id?: string },
  pagination: { skip: number; take?: number }
): Promise<{ connections: McpConnection[]; count: number }> {
  const service = container.resolve<McpAuthModuleService>(MCP_AUTH_MODULE)
  const [grants, count] = await service.listAndCountMcpGrants(
    {
      revoked_at: null,
      ...(filters.id ? { id: filters.id } : {}),
      ...(filters.actor ? { actor_type: filters.actor.type, actor_id: filters.actor.id } : {}),
    },
    { skip: pagination.skip, take: pagination.take, order: { created_at: "DESC" } }
  )
  const clients = grants.length
    ? await service.listMcpClients(
        { id: [...new Set(grants.map((grant) => grant.client_id))] },
        { select: ["id", "client_name"] }
      )
    : []
  const names = new Map(clients.map((client) => [client.id, client.client_name]))

  return {
    count,
    connections: grants.map((grant) => ({
      id: grant.id,
      client_id: grant.client_id,
      client_name: names.get(grant.client_id) ?? "MCP client",
      endpoint: grant.endpoint,
      actor_type: grant.actor_type,
      actor_id: grant.actor_id,
      created_at: new Date(grant.created_at).toISOString(),
    })),
  }
}
