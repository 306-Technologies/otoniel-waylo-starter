import type { CompanyMembership } from "@waylo-commerce/types"

export function toMembershipResponse(
  membership: CompanyMembership,
): CompanyMembership {
  return {
    company_id: membership.company_id,
    employee_id: membership.employee_id,
    role: membership.role,
    status: membership.status,
    company_status: membership.company_status,
    permissions: [...membership.permissions],
  }
}
