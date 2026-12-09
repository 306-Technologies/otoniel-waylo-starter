import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { retrieveSavedCartAccess } from "../../../../saved-carts/access"
import type { UpdateSavedCart } from "../../../../schemas/saved-carts"
import { deleteSavedCartWorkflow } from "../../../../workflows/delete-saved-cart"
import { updateSavedCartWorkflow } from "../../../../workflows/update-saved-cart"
import {
  retrieveSavedCartDetail,
  retrieveSavedCartSummary,
  type SavedCart,
  type SavedCartDetail,
} from "../../../projections/saved-cart"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ saved_cart: SavedCartDetail }>) {
  const customerId = req.auth_context.actor_id
  const { saved_cart } = await retrieveSavedCartAccess(req.scope, req.params.id, customerId)
  res.status(200).json({ saved_cart: await retrieveSavedCartDetail(req.scope, saved_cart, customerId) })
}

export async function POST(req: AuthenticatedMedusaRequest<UpdateSavedCart>, res: MedusaResponse<{ saved_cart: SavedCart }>) {
  const customerId = req.auth_context.actor_id
  const { result } = await updateSavedCartWorkflow(req.scope).run({
    input: { ...req.validatedBody, id: req.params.id, customer_id: customerId },
  })
  res.status(200).json({ saved_cart: await retrieveSavedCartSummary(req.scope, result, customerId) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "saved_cart"; deleted: true }>
) {
  await deleteSavedCartWorkflow(req.scope).run({
    input: { id: req.params.id, customer_id: req.auth_context.actor_id },
  })
  res.status(200).json({ id: req.params.id, object: "saved_cart", deleted: true })
}
