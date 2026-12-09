import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { BulkAddLineItems } from "../../../../../../schemas/quick-order"
import { bulkAddToCartWorkflow } from "../../../../../../workflows/bulk-add-to-cart"
import type { BulkAddResponse } from "../../../../../projections/quick-order"

export async function POST(req: AuthenticatedMedusaRequest<BulkAddLineItems>, res: MedusaResponse<BulkAddResponse>) {
  const { result } = await bulkAddToCartWorkflow(req.scope).run({
    input: { cart_id: req.params.id, customer_id: req.auth_context.actor_id, items: req.validatedBody.items },
  })
  res.status(200).json(result)
}
