import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { ListMcpConnectionsQuery } from "../../../../../schemas/mcp-connections"
import { listMcpConnections, type McpConnection } from "../../../../projections/mcp-connection"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListMcpConnectionsQuery>,
  res: MedusaResponse<{ connections: McpConnection[]; count: number; limit: number; offset: number }>
) {
  const { skip = 0, take } = req.queryConfig.pagination
  const { connections, count } = await listMcpConnections(
    req.scope,
    { actor: { type: "user", id: req.auth_context.actor_id } },
    { skip, take }
  )
  res.status(200).json({ connections, count, limit: take ?? connections.length, offset: skip })
}
