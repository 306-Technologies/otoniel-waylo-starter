import type { McpEndpoint } from "../../modules/mcp-auth/types"

export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60
export const AUTHORIZATION_CODE_TTL_SECONDS = 10 * 60
export const CONFIRMATION_TTL_SECONDS = 5 * 60
export const MINTED_JWT_TTL = "5m"

export const MCP_SCOPE = "mcp"

export const ENDPOINT_ACTOR = {
  admin: "user",
  store: "customer",
} as const

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"])

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value)
  } catch {
    return undefined
  }
}

// https anywhere, or http on this machine (native clients listen on loopback,
// RFC 8252). No fragments, and no credentials in the URL.
export function isAllowedRedirectUri(value: string): boolean {
  const url = parseUrl(value)
  if (!url || url.hash || url.username || url.password || value.length > 2000) {
    return false
  }
  return (
    url.protocol === "https:" ||
    (url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname))
  )
}

// A token is bound to one endpoint (RFC 8707). The resource names it by path,
// so a store behind a proxy that rewrites the host still matches.
export function endpointForResource(resource: string): McpEndpoint | undefined {
  const url = parseUrl(resource)
  if (!url || url.search || url.hash) {
    return undefined
  }
  const path = url.pathname.replace(/\/+$/, "")
  if (path === "/mcp/admin") {
    return "admin"
  }
  if (path === "/mcp/store") {
    return "store"
  }
  return undefined
}

export function resourceUrl(baseUrl: string, endpoint: McpEndpoint): string {
  return `${baseUrl}/mcp/${endpoint}`
}

export function protectedResourceMetadataUrl(baseUrl: string, endpoint: McpEndpoint): string {
  return `${baseUrl}/.well-known/oauth-protected-resource/mcp/${endpoint}`
}

export function authorizationServerMetadata(baseUrl: string) {
  return {
    issuer: baseUrl,
    authorization_endpoint: `${baseUrl}/oauth/authorize`,
    token_endpoint: `${baseUrl}/oauth/token`,
    registration_endpoint: `${baseUrl}/oauth/register`,
    revocation_endpoint: `${baseUrl}/oauth/revoke`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    revocation_endpoint_auth_methods_supported: ["none"],
    scopes_supported: [MCP_SCOPE],
  }
}

export function protectedResourceMetadata(baseUrl: string, endpoint: McpEndpoint) {
  return {
    resource: resourceUrl(baseUrl, endpoint),
    authorization_servers: [baseUrl],
    bearer_methods_supported: ["header"],
    scopes_supported: [MCP_SCOPE],
    resource_name:
      endpoint === "admin" ? "Waylo Commerce for staff" : "Waylo Commerce for buyers",
  }
}

// MCP_PUBLIC_URL when set, so the issuer doesn't depend on the Host header.
export function publicBaseUrl(
  configured: string | undefined,
  request: { protocol: string; host: string | undefined }
): string {
  if (configured) {
    return new URL(configured).origin
  }
  return `${request.protocol}://${request.host ?? "localhost"}`
}
