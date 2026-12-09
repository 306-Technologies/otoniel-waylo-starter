import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AddSavedCartItems } from "../../../../../schemas/saved-carts"
import { addSavedCartItemsWorkflow } from "../../../../../workflows/add-saved-cart-items"
import { retrieveSavedCartDetail, type SavedCartDetail } from "../../../../projections/saved-cart"

export async function POST(
  req: AuthenticatedMedusaRequest<AddSavedCartItems>,
  res: MedusaResponse<{ saved_cart: SavedCartDetail }>
) {
  const customerId = req.auth_context.actor_id
  const { result } = await addSavedCartItemsWorkflow(req.scope).run({
    input: { id: req.params.id, customer_id: customerId, items: req.validatedBody.items },
  })
  res.status(200).json({ saved_cart: await retrieveSavedCartDetail(req.scope, result, customerId) })
}
