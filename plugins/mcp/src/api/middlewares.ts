import {
  authenticate,
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import { ListMcpAuditEntriesQuerySchema, ListMcpConnectionsQuerySchema } from "../schemas/mcp-connections"
import {
  AuthorizeMcpClientSchema,
  ExchangeMcpTokenSchema,
  RegisterMcpClientSchema,
  RevokeMcpTokenSchema,
} from "../schemas/mcp-oauth"
import { AdminUpdateMcpSettingsSchema } from "../schemas/mcp-settings"
import { authenticateMcp } from "./middlewares/authenticate-mcp"
import {
  authorizationServerMetadataHandler,
  protectedResourceMetadataHandler,
} from "./middlewares/oauth-metadata"
import { rateLimitMcp, rateLimitRegistration } from "./middlewares/rate-limit-mcp"
import { validateOAuthBody } from "./middlewares/validate-oauth-body"

const listQuery = validateAndTransformQuery(ListMcpConnectionsQuerySchema, {
  defaults: ["id"],
  allowed: ["id"],
  isList: true,
})

// Every matcher names its methods, so each registers for its exact path:
// /mcp's secret-key auth must never run on /mcp/admin or /mcp/store.
export default defineMiddlewares({
  routes: [
    {
      matcher: "/mcp",
      method: ["POST"],
      middlewares: [authenticateMcp("admin", { oauth: false, apiKey: true }), rateLimitMcp],
    },
    {
      matcher: "/mcp/admin",
      method: ["POST"],
      middlewares: [authenticateMcp("admin", { oauth: true, apiKey: true }), rateLimitMcp],
    },
    {
      matcher: "/mcp/store",
      method: ["POST"],
      middlewares: [authenticateMcp("store", { oauth: true, apiKey: false }), rateLimitMcp],
    },
    {
      matcher: "/.well-known/oauth-authorization-server",
      method: ["GET"],
      middlewares: [authorizationServerMetadataHandler],
    },
    {
      matcher: "/.well-known/oauth-protected-resource/mcp/admin",
      method: ["GET"],
      middlewares: [protectedResourceMetadataHandler("admin")],
    },
    {
      matcher: "/.well-known/oauth-protected-resource/mcp/store",
      method: ["GET"],
      middlewares: [protectedResourceMetadataHandler("store")],
    },
    {
      matcher: "/oauth/register",
      method: ["POST"],
      middlewares: [
        rateLimitRegistration,
        validateOAuthBody(RegisterMcpClientSchema, "invalid_client_metadata"),
      ],
    },
    {
      matcher: "/oauth/authorize",
      method: ["POST"],
      middlewares: [
        authenticate(["user", "customer"], ["bearer"], {
          allowUnauthenticated: true,
          requireMfa: true,
        }),
        validateAndTransformBody(AuthorizeMcpClientSchema),
      ],
    },
    {
      matcher: "/oauth/token",
      method: ["POST"],
      middlewares: [validateOAuthBody(ExchangeMcpTokenSchema, "invalid_request")],
    },
    {
      matcher: "/oauth/revoke",
      method: ["POST"],
      middlewares: [validateOAuthBody(RevokeMcpTokenSchema, "invalid_request")],
    },
    {
      matcher: "/admin/mcp/settings",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminUpdateMcpSettingsSchema)],
    },
    // Each staff member's own connections: a person, never a secret API key.
    {
      matcher: "/admin/mcp/me/connections",
      method: ["GET"],
      middlewares: [authenticate("user", ["bearer", "session"]), listQuery],
    },
    {
      matcher: "/admin/mcp/me/connections/:id",
      method: ["DELETE"],
      middlewares: [authenticate("user", ["bearer", "session"])],
    },
    {
      matcher: "/admin/mcp/connections",
      method: ["GET"],
      middlewares: [listQuery],
    },
    {
      matcher: "/admin/mcp/audit",
      method: ["GET"],
      middlewares: [
        validateAndTransformQuery(ListMcpAuditEntriesQuerySchema, {
          defaults: ["id"],
          allowed: ["id"],
          isList: true,
        }),
      ],
    },
    {
      matcher: "/store/mcp/connections",
      method: ["GET"],
      middlewares: [authenticate("customer", ["bearer", "session"]), listQuery],
    },
    {
      matcher: "/store/mcp/connections/:id",
      method: ["DELETE"],
      middlewares: [authenticate("customer", ["bearer", "session"])],
    },
  ],
})
