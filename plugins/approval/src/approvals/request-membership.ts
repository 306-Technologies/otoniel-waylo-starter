import { MedusaError } from "@medusajs/framework/utils"
import type { CompanyMembership } from "@waylo-commerce/types"
import type { ApprovalRequestFilters } from "../api/projections/approval-request"

// Membership loaded by the load-approval-membership middleware, kept per
// request without widening Medusa's request type.
const membershipByRequest = new WeakMap<object, CompanyMembership | null>()

export function setRequestMembership(
  req: object,
  membership: CompanyMembership | null
) {
  membershipByRequest.set(req, membership)
}

export function getRequestMembership(req: object): CompanyMembership | null {
  if (!membershipByRequest.has(req)) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "Company membership was not loaded for this route. Register loadApprovalMembership in src/api/middlewares.ts."
    )
  }

  return membershipByRequest.get(req) ?? null
}

// Approvers see their company's requests; everyone else sees their own.
export function visibleApprovalFilters(
  membership: CompanyMembership
): ApprovalRequestFilters {
  return membership.permissions.includes("approve")
    ? { company_id: membership.company_id }
    : { company_id: membership.company_id, requested_by: membership.employee_id }
}
