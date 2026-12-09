import type {
  CompanyMembership,
  CompanyPermission,
} from "@waylo-commerce/types"
import {
  companyNotActiveError,
  companyNotFoundError,
  permissionDeniedError,
} from "../errors"

export type CompanyPermissionCheck = {
  // `any` means any active employee.
  permission: CompanyPermission | "any"
  // Writes and checkout need an `active` company. Reads don't.
  requireActiveCompany: boolean
}

// The one permission check, used by the route middleware and the workflow
// step. Order: no company (404), then permission (403), then company status.
export function assertCompanyPermission(
  membership: CompanyMembership | null,
  { permission, requireActiveCompany }: CompanyPermissionCheck,
): CompanyMembership {
  if (!membership) {
    throw companyNotFoundError()
  }

  const allowed =
    membership.status === "active" &&
    (permission === "any" || membership.permissions.includes(permission))

  if (!allowed) {
    throw permissionDeniedError(permission)
  }

  if (requireActiveCompany && membership.company_status !== "active") {
    throw companyNotActiveError()
  }

  return membership
}
