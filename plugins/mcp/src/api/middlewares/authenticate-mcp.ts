import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { authenticate } from "@medusajs/framework/http"
import { setMcpState } from "../../mcp/auth/actor"
import { protectedResourceMetadataUrl } from "../../mcp/auth/oauth"
import { requestBaseUrl } from "../../mcp/auth/public-url"
import { verifyAccessToken } from "../../mcp/auth/verify-access-token"
import type { McpEndpoint } from "../../modules/mcp-auth/types"

type Accepts = { oauth: boolean; apiKey: boolean }

const apiKeyAuth = authenticate("user", ["api-key"])

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

// The key Medusa's api-key auth set on the request, if it accepted one.
function apiKeyId(req: object): string | undefined {
  const context = "auth_context" in req ? req.auth_context : undefined
  return isRecord(context) && context.actor_type === "api-key" && typeof context.actor_id === "string"
    ? context.actor_id
    : undefined
}

// /mcp/* is outside /admin and /store, so Medusa authenticates none of it.
// /mcp/admin takes a staff OAuth token or a secret API key, /mcp/store only a
// customer OAuth token, and the /mcp alias only a secret API key (ADR 0023).
export function authenticateMcp(endpoint: McpEndpoint, accepts: Accepts) {
  return async (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
    const header = req.headers.authorization ?? ""
    const unauthorized = (error?: "invalid_token") => {
      if (accepts.oauth) {
        const metadata = protectedResourceMetadataUrl(requestBaseUrl(req), endpoint)
        res.setHeader(
          "WWW-Authenticate",
          `Bearer resource_metadata="${metadata}"${error ? `, error="${error}"` : ""}`
        )
      }
      res.status(401).json({ message: "Unauthorized" })
    }

    if (accepts.oauth && /^Bearer\s/i.test(header)) {
      const actor = await verifyAccessToken(req.scope, header.slice(7).trim(), endpoint)
      if (!actor) {
        return unauthorized("invalid_token")
      }
      setMcpState(req, { endpoint, actor })
      return next()
    }

    if (accepts.apiKey && /^Basic\s/i.test(header)) {
      return apiKeyAuth(req, res, (error?: unknown) => {
        if (error) {
          return next(error)
        }
        const keyId = apiKeyId(req)
        if (!keyId) {
          return unauthorized()
        }
        setMcpState(req, {
          endpoint,
          actor: { type: "api-key", id: keyId, authorization: header },
        })
        next()
      })
    }

    unauthorized()
  }
}
