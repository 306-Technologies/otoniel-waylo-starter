import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"
import type { AdminUpdateCompany } from "../../../schemas/companies"

export type UpdateCompanyStepInput = {
  id: string
  update: AdminUpdateCompany
}

export const updateCompanyStep = createStep(
  "update-company",
  async ({ id, update }: UpdateCompanyStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const previous = await companies.retrieveCompany(id)
    const company = await companies.updateCompanies({ id, ...update })

    return new StepResponse(company, previous)
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.updateCompanies({
      id: previous.id,
      name: previous.name,
      email: previous.email,
      phone: previous.phone,
      tax_id: previous.tax_id,
      currency_code: previous.currency_code,
      status: previous.status,
      settings_override: previous.settings_override,
      metadata: previous.metadata,
    })
  }
)
