import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import {
  assertCompanyPermission,
  type CompanyPermissionCheck,
} from "@waylo-commerce/company/membership"
import { getRequestMembership } from "../../quotes/request-membership"

// Early rejection. The store workflows run the same check again in
// assertQuoteAccessStep.
export function requireQuotePermission(check: CompanyPermissionCheck) {
  return (
    req: MedusaRequest,
    _res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    try {
      assertCompanyPermission(getRequestMembership(req), check)
      next()
    } catch (error) {
      next(error)
    }
  }
}
