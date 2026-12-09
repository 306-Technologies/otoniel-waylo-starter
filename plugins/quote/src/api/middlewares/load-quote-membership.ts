import type {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { getCompanyMembership } from "@waylo-commerce/company/membership"
import { assertQuotesEnabled } from "../../quotes/quote-settings"
import { setRequestMembership } from "../../quotes/request-membership"

function isAuthenticated(
  req: MedusaRequest
): req is AuthenticatedMedusaRequest {
  return "auth_context" in req && Boolean(req.auth_context)
}

// Every /store/quotes route: quotes switched on, then the signed-in
// customer's company membership. Registered after authenticate("customer").
export async function loadQuoteMembership(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  try {
    if (
      !isAuthenticated(req) ||
      req.auth_context.actor_type !== "customer" ||
      !req.auth_context.actor_id
    ) {
      throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Unauthorized")
    }

    await assertQuotesEnabled(req.scope)
    setRequestMembership(
      req,
      await getCompanyMembership(req.scope, req.auth_context.actor_id)
    )
    next()
  } catch (error) {
    next(error)
  }
}
