import type { MedusaContainer } from "@medusajs/framework/types"
import { MCP_AUTH_MODULE } from "../../modules/mcp-auth"
import type McpAuthModuleService from "../../modules/mcp-auth/service"

export type RegisteredClient = { id: string; client_name: string; redirect_uris: string[] }

export async function findClient(
  container: MedusaContainer,
  clientId: string
): Promise<RegisteredClient | undefined> {
  const service = container.resolve<McpAuthModuleService>(MCP_AUTH_MODULE)
  const [client] = await service.listMcpClients(
    { id: clientId },
    { select: ["id", "client_name", "redirect_uris"] }
  )
  return client
    ? { id: client.id, client_name: client.client_name, redirect_uris: client.redirect_uris }
    : undefined
}

// Exact match only (OAuth 2.1): no prefixes or wildcards.
export function hasRedirectUri(client: RegisteredClient, redirectUri: string): boolean {
  return client.redirect_uris.includes(redirectUri)
}

export function redirectWith(redirectUri: string, params: Record<string, string | undefined>): string {
  const url = new URL(redirectUri)
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(key, value)
    }
  }
  return url.toString()
}
