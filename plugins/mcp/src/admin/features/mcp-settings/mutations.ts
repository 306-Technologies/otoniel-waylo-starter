import { useMutation, useQueryClient } from "@tanstack/react-query"
import { mcpSettingsApi } from "./api"
import { mcpSettingsKeys } from "./query-keys"
import type { McpSettingsUpdate } from "./types"

export function useUpdateMcpSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (settings: McpSettingsUpdate) => mcpSettingsApi.update(settings),
    onSuccess: (response) => {
      queryClient.setQueryData(mcpSettingsKeys.all, response)
      return queryClient.invalidateQueries({ queryKey: mcpSettingsKeys.all })
    },
  })
}
