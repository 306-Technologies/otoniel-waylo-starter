import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import type { AdminAccess } from "@waylo-commerce/types"
import { loadUserAccess } from "../../../../access/load-user-access"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ access: AdminAccess }>
) {
  if (req.auth_context.actor_type !== "user") {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Only admin users have roles. Secret API keys aren't limited by them."
    )
  }

  res.status(200).json({
    access: await loadUserAccess(req.scope, req.auth_context.actor_id),
  })
}
