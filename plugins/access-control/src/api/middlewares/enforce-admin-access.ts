import type {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import {
  decideApiKeyAccess,
  decideRouteAccess,
} from "../../access/decide-access"
import { loadUserAccess } from "../../access/load-user-access"

function isAuthenticated(
  req: MedusaRequest
): req is AuthenticatedMedusaRequest {
  return "auth_context" in req && Boolean(req.auth_context)
}

const forbidden = (message: string) =>
  new MedusaError(MedusaError.Types.FORBIDDEN, message)

// Admin auth runs before every plugin middleware, so `auth_context` is set
// here unless the route opted out of auth (invite accept).
export async function enforceAdminAccess(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  if (!isAuthenticated(req)) {
    return next()
  }

  const { actor_type, actor_id } = req.auth_context
  const path = req.originalUrl ?? req.url

  if (actor_type !== "user" || !actor_id) {
    return decideApiKeyAccess(path, req.method).allowed
      ? next()
      : next(forbidden("Only a Super Admin can do this."))
  }

  try {
    const access = await loadUserAccess(req.scope, actor_id)
    const decision = decideRouteAccess({
      access,
      path,
      method: req.method,
      actorId: actor_id,
    })

    if (decision.allowed) {
      return next()
    }

    next(
      forbidden(
        decision.reason === "super_admin_only"
          ? "Only a Super Admin can do this."
          : `Your role doesn't allow this. It needs the "${decision.permission}" permission.`
      )
    )
  } catch (error) {
    next(error)
  }
}
