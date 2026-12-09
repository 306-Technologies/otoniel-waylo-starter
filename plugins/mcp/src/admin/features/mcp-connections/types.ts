import type { AdminApiComponents } from "@waylo-commerce/types"

export type McpConnection = AdminApiComponents["schemas"]["McpConnection"]
export type McpAuditEntry = AdminApiComponents["schemas"]["McpAuditEntry"]

export type McpConnectionList = {
  connections: McpConnection[]
  count: number
  limit: number
  offset: number
}

export type McpAuditList = {
  audit_entries: McpAuditEntry[]
  count: number
  limit: number
  offset: number
}

export type McpAuditFilters = {
  actor_id?: string
  created_after?: string
  created_before?: string
  offset: number
}
