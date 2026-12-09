import type {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { countSuperAdminsAfterChange } from "../../access/count-super-admins"
import { loadUserAccess } from "../../access/load-user-access"

function isAuthenticated(
  req: MedusaRequest
): req is AuthenticatedMedusaRequest {
  return "auth_context" in req && Boolean(req.auth_context)
}

// Medusa's delete-user route has no hook, so this guards it: only a Super
// Admin deletes a Super Admin, and never the last one.
export async function refuseDeletingLastSuperAdmin(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  try {
    const target = await loadUserAccess(req.scope, req.params.id)
    if (!target.is_super_admin) {
      return next()
    }

    const caller =
      isAuthenticated(req) && req.auth_context.actor_type === "user"
        ? await loadUserAccess(req.scope, req.auth_context.actor_id)
        : null
    if (!caller?.is_super_admin) {
      throw new MedusaError(
        MedusaError.Types.FORBIDDEN,
        "Only a Super Admin can delete a Super Admin."
      )
    }

    const remaining = await countSuperAdminsAfterChange(req.scope, {
      user_id: req.params.id,
      next_role_ids: [],
    })
    if (remaining === 0) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "This is the last Super Admin. Make someone else a Super Admin first."
      )
    }
    next()
  } catch (error) {
    next(error)
  }
}
