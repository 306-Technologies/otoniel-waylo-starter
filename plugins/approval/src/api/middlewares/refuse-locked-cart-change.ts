import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { assertCartUnlocked } from "../../approvals/cart-lock"

// Deleting a line item has no workflow hook to lock, so the route is
// checked here instead (ADR 0005).
export async function refuseLockedCartChange(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  try {
    await assertCartUnlocked(req.scope, req.params.id)
    next()
  } catch (error) {
    next(error)
  }
}
