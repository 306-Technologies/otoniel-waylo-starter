import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { revokeMcpGrantsWorkflow } from "../../../../../workflows"
import { listMcpConnections } from "../../../../projections/mcp-connection"

// Super Admins only (SUPER_ADMIN_ROUTES in the access-control plugin).
export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: string; deleted: boolean }>
) {
  const { count } = await listMcpConnections(req.scope, { id: req.params.id }, { skip: 0, take: 1 })
  if (!count) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "MCP connection not found")
  }
  await revokeMcpGrantsWorkflow(req.scope).run({ input: { ids: [req.params.id] } })
  res.status(200).json({ id: req.params.id, object: "mcp_connection", deleted: true })
}
