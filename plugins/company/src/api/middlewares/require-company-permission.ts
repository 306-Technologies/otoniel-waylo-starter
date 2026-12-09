import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import {
  assertCompanyPermission,
  type CompanyPermissionCheck,
} from "../../membership/assert-company-permission"
import { getRequestMembership } from "../../membership/request-membership"

// Rejects early when the caller's role lacks the permission. Workflows run
// the same check again in assertCompanyPermissionStep, which is the
// enforcement point for callers that don't go through a route.
export function requireCompanyPermission(check: CompanyPermissionCheck) {
  return (
    req: MedusaRequest,
    _res: MedusaResponse,
    next: MedusaNextFunction,
  ) => {
    try {
      assertCompanyPermission(getRequestMembership(req), check)
      next()
    } catch (error) {
      next(error)
    }
  }
}
