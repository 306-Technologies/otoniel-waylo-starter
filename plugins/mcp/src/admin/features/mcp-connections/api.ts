import { sdk } from "../../lib/sdk"
import type { McpAuditFilters, McpAuditList, McpConnectionList } from "./types"

export const AUDIT_PAGE_SIZE = 20

export const mcpConnectionsApi = {
  listMine: () => sdk.client.fetch<McpConnectionList>("/admin/mcp/me/connections", { query: { limit: 50 } }),
  revokeMine: (id: string) =>
    sdk.client.fetch(`/admin/mcp/me/connections/${encodeURIComponent(id)}`, { method: "DELETE" }),
  listAll: () => sdk.client.fetch<McpConnectionList>("/admin/mcp/connections", { query: { limit: 100 } }),
  revoke: (id: string) => sdk.client.fetch(`/admin/mcp/connections/${encodeURIComponent(id)}`, { method: "DELETE" }),
  listAudit: (filters: McpAuditFilters) =>
    sdk.client.fetch<McpAuditList>("/admin/mcp/audit", {
      query: {
        limit: AUDIT_PAGE_SIZE,
        offset: filters.offset,
        ...(filters.actor_id ? { actor_id: filters.actor_id } : {}),
        ...(filters.created_after ? { created_after: filters.created_after } : {}),
        ...(filters.created_before ? { created_before: filters.created_before } : {}),
      },
    }),
}
