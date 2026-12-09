import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"
import type { AdminCreateCompany } from "../../../schemas/companies"

export type CreateCompanyStepInput = AdminCreateCompany & {
  currency_code: string
  customer_group_id: string
}

export const createCompanyStep = createStep(
  "create-company",
  async (input: CreateCompanyStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const company = await companies.createCompanies({
      name: input.name,
      email: input.email,
      phone: input.phone ?? null,
      tax_id: input.tax_id ?? null,
      currency_code: input.currency_code,
      status: input.status,
      customer_group_id: input.customer_group_id,
      settings_override: input.settings_override ?? null,
      metadata: input.metadata ?? null,
    })

    return new StepResponse(company, company.id)
  },
  async (companyId, { container }) => {
    if (!companyId) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.deleteCompanies(companyId)
  }
)
