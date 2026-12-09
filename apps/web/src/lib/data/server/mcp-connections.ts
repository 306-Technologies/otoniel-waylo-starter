import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import type { McpConnection, StoreMcpConnectionsResponse } from "@/types/mcp"

// AI clients the customer connected to the MCP server at /mcp/store.
export const listMcpConnections = async (): Promise<McpConnection[]> => {
  const { connections } = await sdk.client.fetch<StoreMcpConnectionsResponse>(
    "/store/mcp/connections",
    {
      method: "GET",
      headers: await getAuthHeaders(),
      query: { limit: 50 },
    }
  )
  return connections
}

export const revokeMcpConnection = async (id: string): Promise<void> => {
  await sdk.client.fetch(`/store/mcp/connections/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: await getAuthHeaders(),
  })
}
