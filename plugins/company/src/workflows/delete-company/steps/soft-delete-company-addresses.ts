import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

// Addresses are a plain column on the company, not a relation, so a company
// delete removes them explicitly.
export const softDeleteCompanyAddressesStep = createStep(
  "soft-delete-company-addresses",
  async (ids: string[], { container }) => {
    if (ids.length) {
      const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
      await companies.softDeleteCompanyAddresses(ids)
    }

    return new StepResponse(undefined, ids)
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.restoreCompanyAddresses(ids)
  }
)
