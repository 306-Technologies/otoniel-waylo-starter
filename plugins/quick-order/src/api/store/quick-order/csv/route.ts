import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { retrieveCustomerCart } from "../../../../quick-order/carts"
import { lookupQuickOrderRows, type QuickOrderLookup } from "../../../../quick-order/lookup"
import { parseQuickOrderCsv } from "../../../../quick-order/rows"
import { type LookupCsv, MAX_LOOKUP_ROWS } from "../../../../schemas/quick-order"

export async function POST(req: AuthenticatedMedusaRequest<LookupCsv>, res: MedusaResponse<QuickOrderLookup>) {
  const customerId = req.auth_context.actor_id
  const cart = await retrieveCustomerCart(req.scope, req.validatedBody.cart_id, customerId)
  const { rows, errors } = parseQuickOrderCsv(req.validatedBody.csv, MAX_LOOKUP_ROWS)
  res.status(200).json(await lookupQuickOrderRows(req.scope, cart, customerId, rows, errors))
}
