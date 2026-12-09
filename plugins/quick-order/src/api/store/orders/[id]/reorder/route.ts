import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { Reorder } from "../../../../../schemas/quick-order"
import { reorderWorkflow } from "../../../../../workflows/reorder"
import type { ReorderResponse } from "../../../../projections/quick-order"

export async function POST(req: AuthenticatedMedusaRequest<Reorder>, res: MedusaResponse<ReorderResponse>) {
  const { result } = await reorderWorkflow(req.scope).run({
    input: { order_id: req.params.id, cart_id: req.validatedBody.cart_id, customer_id: req.auth_context.actor_id },
  })
  res.status(200).json(result)
}
