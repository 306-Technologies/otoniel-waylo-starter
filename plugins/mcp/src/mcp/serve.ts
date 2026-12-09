import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js"
import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { getMcpState } from "./auth/actor"
import { resolveBaseUrl } from "./call-api"
import { registeredRouteKeys } from "./registered-routes"
import { createMcpServer } from "./server"

let registered: Set<string> | undefined

export async function serveMcp(req: MedusaRequest, res: MedusaResponse) {
  const state = getMcpState(req)
  if (!state) {
    throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Unauthorized")
  }

  registered ??= registeredRouteKeys(req.app)
  const server = createMcpServer({
    container: req.scope,
    baseUrl: resolveBaseUrl(process.env.MCP_BACKEND_URL || undefined, req.socket.localPort),
    endpoint: state.endpoint,
    actor: state.actor,
    registeredRoutes: registered,
  })
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  })
  res.on("close", () => {
    void transport.close()
    void server.close()
  })

  await server.connect(transport)
  await transport.handleRequest(req, res, req.body)
}

// Stateless: no session to stream from or to end.
export function methodNotAllowed(_req: MedusaRequest, res: MedusaResponse) {
  res.status(405).json({
    jsonrpc: "2.0",
    error: { code: -32000, message: "Method not allowed." },
    id: null,
  })
}
