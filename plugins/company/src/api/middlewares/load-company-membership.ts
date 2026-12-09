import type {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { getCompanyMembership } from "../../membership/get-company-membership"
import { setRequestMembership } from "../../membership/request-membership"

function isAuthenticated(
  req: MedusaRequest,
): req is AuthenticatedMedusaRequest {
  return "auth_context" in req && Boolean(req.auth_context)
}

// Resolves the signed-in customer's company membership once per request.
// Registered after `authenticate("customer", ...)` on every
// /store/companies/me route and on /store/buyer-identity/token.
export async function loadCompanyMembership(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction,
) {
  try {
    // Customers only: an admin or other actor must never be read as a buyer.
    if (
      !isAuthenticated(req) ||
      req.auth_context.actor_type !== "customer" ||
      !req.auth_context.actor_id
    ) {
      throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Unauthorized")
    }

    setRequestMembership(
      req,
      await getCompanyMembership(req.scope, req.auth_context.actor_id),
    )
    next()
  } catch (error) {
    next(error)
  }
}
