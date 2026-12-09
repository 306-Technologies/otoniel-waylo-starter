import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  authorizationServerMetadata,
  protectedResourceMetadata,
} from "../../mcp/auth/oauth"
import { requestBaseUrl } from "../../mcp/auth/public-url"
import type { McpEndpoint } from "../../modules/mcp-auth/types"

// Served from middleware: route files can't live in a .well-known folder,
// which the build skips.
export function authorizationServerMetadataHandler(req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*")
  res.setHeader("Cache-Control", "no-store")
  res.status(200).json(authorizationServerMetadata(requestBaseUrl(req)))
}

export function protectedResourceMetadataHandler(endpoint: McpEndpoint) {
  return (req: MedusaRequest, res: MedusaResponse) => {
    res.setHeader("Access-Control-Allow-Origin", "*")
    res.setHeader("Cache-Control", "no-store")
    res.status(200).json(protectedResourceMetadata(requestBaseUrl(req), endpoint))
  }
}
