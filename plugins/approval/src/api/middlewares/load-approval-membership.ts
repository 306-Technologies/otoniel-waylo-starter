import type {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { getCompanyMembership } from "@waylo-commerce/company/membership"
import { setRequestMembership } from "../../approvals/request-membership"

function isAuthenticated(
  req: MedusaRequest
): req is AuthenticatedMedusaRequest {
  return "auth_context" in req && Boolean(req.auth_context)
}

// Every /store/approval-requests route. Registered after
// authenticate("customer").
export async function loadApprovalMembership(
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

    setRequestMembership(
      req,
      await getCompanyMembership(req.scope, req.auth_context.actor_id)
    )
    next()
  } catch (error) {
    next(error)
  }
}
