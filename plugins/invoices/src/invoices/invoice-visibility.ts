import type { CompanyMembership } from "@waylo-commerce/types"

export type InvoiceOrderOwner = {
  customer_id: string | null
  company_id: string | null
}

export function canSeeOrderInvoice(
  order: InvoiceOrderOwner,
  customerId: string,
  membership: CompanyMembership | null
): boolean {
  if (order.customer_id === customerId) {
    return true
  }

  return (
    membership !== null &&
    membership.status === "active" &&
    membership.permissions.includes("view_company_orders") &&
    order.company_id !== null &&
    order.company_id === membership.company_id
  )
}
