import type { MedusaContainer } from "@medusajs/framework/types"
import { COMPANY_MODULE } from "../modules/company"
import type CompanyModuleService from "../modules/company/service"
import { readNetTermsOrders } from "./get-company-balance"
import { isSettled } from "./net-terms-balance"

// Whether the company still owes money on any net-terms order, in any
// currency.
export async function hasOpenInvoices(
  container: MedusaContainer,
  companyId: string
): Promise<boolean> {
  const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
  const recorded = await companies.listNetTermsOrders(
    { company_id: companyId, settled_at: null },
    { select: ["order_id", "due_at"] }
  )
  const orders = await readNetTermsOrders(container, recorded)

  return orders.some((order) => !isSettled(order))
}
