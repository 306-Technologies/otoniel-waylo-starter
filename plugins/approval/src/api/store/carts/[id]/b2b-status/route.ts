import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { CartB2BStatus } from "@waylo-commerce/types"
import { getCartB2BStatus } from "../../../../../approvals/cart-b2b-status"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ b2b_status: CartB2BStatus }>
) {
  res.status(200).json({
    b2b_status: await getCartB2BStatus(
      req.scope,
      req.params.id,
      req.auth_context.actor_id
    ),
  })
}
