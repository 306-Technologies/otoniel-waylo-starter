import type { McpAuditFilters } from "./types"

export const mcpConnectionKeys = {
  all: ["mcp-connections"] as const,
  mine: () => [...mcpConnectionKeys.all, "mine"] as const,
  everyone: () => [...mcpConnectionKeys.all, "everyone"] as const,
  audit: (filters: McpAuditFilters) => ["mcp-audit", filters] as const,
}
