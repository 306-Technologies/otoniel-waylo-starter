import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { COMPANY_MODULE } from "../../../../../modules/company"
import type CompanyModuleService from "../../../../../modules/company/service"
import {
  toAdminCustomerCompany,
  type AdminCustomerCompanyResponse,
} from "../../../../projections/customer-company"

// The employee-customer link is read-only from the employee side, so the
// native customer routes can't return the company. This reads it here.
export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ company: AdminCustomerCompanyResponse | null }>
) {
  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  const [employee] = await companies.listEmployees(
    { customer_id: req.params.id, status: ["invited", "active"] },
    { relations: ["company", "spending_limits"], take: 1 }
  )

  res.status(200).json({
    company: employee?.company ? toAdminCustomerCompany(employee) : null,
  })
}
