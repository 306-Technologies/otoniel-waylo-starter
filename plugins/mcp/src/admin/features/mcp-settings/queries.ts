import { useQuery } from "@tanstack/react-query"
import { mcpSettingsApi } from "./api"
import { mcpSettingsKeys } from "./query-keys"

export function useMcpSettings() {
  return useQuery({
    queryKey: mcpSettingsKeys.all,
    queryFn: () => mcpSettingsApi.retrieve(),
  })
}
