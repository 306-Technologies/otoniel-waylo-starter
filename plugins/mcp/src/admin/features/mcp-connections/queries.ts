import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { mcpConnectionsApi } from "./api"
import { mcpConnectionKeys } from "./query-keys"
import type { McpAuditFilters } from "./types"

export function useMyMcpConnections() {
  return useQuery({ queryKey: mcpConnectionKeys.mine(), queryFn: () => mcpConnectionsApi.listMine() })
}

export function useAllMcpConnections() {
  return useQuery({
    queryKey: mcpConnectionKeys.everyone(),
    queryFn: () => mcpConnectionsApi.listAll(),
    retry: false,
  })
}

export function useMcpAudit(filters: McpAuditFilters) {
  return useQuery({
    queryKey: mcpConnectionKeys.audit(filters),
    queryFn: () => mcpConnectionsApi.listAudit(filters),
    placeholderData: keepPreviousData,
    retry: false,
  })
}
