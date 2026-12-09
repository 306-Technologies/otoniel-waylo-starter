import { sdk } from "../../lib/sdk"
import type { McpSettings, McpSettingsUpdate } from "./types"

export const mcpSettingsApi = {
  retrieve: () => sdk.client.fetch<{ settings: McpSettings }>("/admin/mcp/settings"),
  update: (settings: McpSettingsUpdate) =>
    sdk.client.fetch<{ settings: McpSettings }>("/admin/mcp/settings", {
      method: "POST",
      body: { settings },
    }),
}
