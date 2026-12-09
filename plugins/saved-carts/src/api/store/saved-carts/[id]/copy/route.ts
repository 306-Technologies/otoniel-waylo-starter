import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { CopySavedCart } from "../../../../../schemas/saved-carts"
import { copySavedCartWorkflow } from "../../../../../workflows/copy-saved-cart"

export async function POST(
  req: AuthenticatedMedusaRequest<CopySavedCart>,
  res: MedusaResponse<{ cart_id: string; added: number }>
) {
  const { result } = await copySavedCartWorkflow(req.scope).run({
    input: { id: req.params.id, customer_id: req.auth_context.actor_id, cart_id: req.validatedBody.cart_id },
  })
  res.status(200).json(result)
}
