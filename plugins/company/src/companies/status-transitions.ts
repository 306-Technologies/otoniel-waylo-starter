import type { CompanyStatus } from "@waylo-commerce/types"

// Allowed company status changes. `pending` to `active` is the approval.
const ALLOWED: Record<CompanyStatus, CompanyStatus[]> = {
  pending: ["active"],
  active: ["suspended"],
  suspended: ["active"],
}

export function isAllowedStatusChange(
  from: CompanyStatus,
  to: CompanyStatus
): boolean {
  return from === to || ALLOWED[from].includes(to)
}

export function isApproval(from: CompanyStatus, to: CompanyStatus): boolean {
  return from === "pending" && to === "active"
}
