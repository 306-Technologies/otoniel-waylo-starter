import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { retrieveCustomerCart } from "../../../../quick-order/carts"
import { lookupQuickOrderRows, type QuickOrderLookup } from "../../../../quick-order/lookup"
import type { LookupSkus } from "../../../../schemas/quick-order"

export async function POST(req: AuthenticatedMedusaRequest<LookupSkus>, res: MedusaResponse<QuickOrderLookup>) {
  const customerId = req.auth_context.actor_id
  const cart = await retrieveCustomerCart(req.scope, req.validatedBody.cart_id, customerId)
  const rows = req.validatedBody.items.map((item, index) => ({ row: index + 1, ...item }))
  res.status(200).json(await lookupQuickOrderRows(req.scope, cart, customerId, rows))
}
