import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

// What the delete has to clean up. Throws not found for a missing company.
// Read-only, so no compensation.
export const loadCompanyForDeleteStep = createStep(
  "load-company-for-delete",
  async (input: { id: string }, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const company = await companies.retrieveCompany(input.id)
    const [employees, addresses] = await Promise.all([
      companies.listEmployees(
        { company: { id: company.id }, status: ["invited", "active"] },
        { select: ["id"] }
      ),
      companies.listCompanyAddresses(
        { company_id: company.id },
        { select: ["id"] }
      ),
    ])

    return new StepResponse({
      id: company.id,
      customer_group_id: company.customer_group_id,
      employee_ids: employees.map((employee) => employee.id),
      address_ids: addresses.map((address) => address.id),
    })
  }
)
