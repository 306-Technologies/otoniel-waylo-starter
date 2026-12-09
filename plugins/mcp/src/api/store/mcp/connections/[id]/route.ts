import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { revokeMcpGrantsWorkflow } from "../../../../../workflows"

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: string; deleted: boolean }>
) {
  await revokeMcpGrantsWorkflow(req.scope).run({
    input: { ids: [req.params.id], actor: { type: "customer", id: req.auth_context.actor_id } },
  })
  res.status(200).json({ id: req.params.id, object: "mcp_connection", deleted: true })
}
