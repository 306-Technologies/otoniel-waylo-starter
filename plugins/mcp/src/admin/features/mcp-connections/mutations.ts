import { useMutation, useQueryClient } from "@tanstack/react-query"
import { mcpConnectionsApi } from "./api"
import { mcpConnectionKeys } from "./query-keys"

export function useRevokeMcpConnection(scope: "mine" | "everyone") {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      scope === "mine" ? mcpConnectionsApi.revokeMine(id) : mcpConnectionsApi.revoke(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: mcpConnectionKeys.all }),
  })
}
