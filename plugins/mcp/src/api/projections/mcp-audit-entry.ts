import type { MedusaContainer } from "@medusajs/framework/types"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { MCP_AUTH_MODULE } from "../../modules/mcp-auth"
import type McpAuthModuleService from "../../modules/mcp-auth/service"

export type McpAuditEntry = AdminApiComponents["schemas"]["McpAuditEntry"]

export async function listMcpAuditEntries(
  container: MedusaContainer,
  filters: { actor_id?: string; created_after?: Date; created_before?: Date },
  pagination: { skip: number; take?: number }
): Promise<{ audit_entries: McpAuditEntry[]; count: number }> {
  const service = container.resolve<McpAuthModuleService>(MCP_AUTH_MODULE)
  const createdAt = {
    ...(filters.created_after ? { $gte: filters.created_after } : {}),
    ...(filters.created_before ? { $lte: filters.created_before } : {}),
  }
  const [rows, count] = await service.listAndCountMcpAuditEntries(
    {
      ...(filters.actor_id ? { actor_id: filters.actor_id } : {}),
      ...(Object.keys(createdAt).length ? { created_at: createdAt } : {}),
    },
    { skip: pagination.skip, take: pagination.take, order: { created_at: "DESC" } }
  )

  return {
    count,
    audit_entries: rows.map((row) => ({
      id: row.id,
      actor_type: row.actor_type,
      actor_id: row.actor_id,
      client_id: row.client_id,
      endpoint: row.endpoint,
      tool: row.tool,
      method: row.method,
      path: row.path,
      status: row.status,
      refusal_code: row.refusal_code,
      created_at: new Date(row.created_at).toISOString(),
    })),
  }
}
