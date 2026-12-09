import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getCompanyMembership } from "@waylo-commerce/company/membership"
import { savedCartService } from "../../../saved-carts/access"
import type { CreateSavedCart } from "../../../schemas/saved-carts"
import { createSavedCartWorkflow } from "../../../workflows/create-saved-cart"
import { listSavedCartSummaries, retrieveSavedCartSummary, type SavedCart } from "../../projections/saved-cart"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ saved_carts: SavedCart[] }>) {
  const customerId = req.auth_context.actor_id
  const service = savedCartService(req.scope)
  const membership = await getCompanyMembership(req.scope, customerId)
  const order = { order: { updated_at: "DESC" as const } }
  const [own, shared] = await Promise.all([
    service.listSavedCarts({ customer_id: customerId }, order),
    membership?.status === "active"
      ? service.listSavedCarts({ company_id: membership.company_id, shared: true }, order)
      : [],
  ])
  const rows = [...own, ...shared.filter((row) => row.customer_id !== customerId)]
  res.status(200).json({ saved_carts: await listSavedCartSummaries(req.scope, rows, customerId) })
}

export async function POST(req: AuthenticatedMedusaRequest<CreateSavedCart>, res: MedusaResponse<{ saved_cart: SavedCart }>) {
  const customerId = req.auth_context.actor_id
  const { result } = await createSavedCartWorkflow(req.scope).run({
    input: { ...req.validatedBody, customer_id: customerId },
  })
  res.status(201).json({ saved_cart: await retrieveSavedCartSummary(req.scope, result, customerId) })
}
