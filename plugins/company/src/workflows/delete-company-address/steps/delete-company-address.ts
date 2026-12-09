import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { retrieveCompanyAddress } from "../../../companies/retrieve-company-address"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export type DeleteCompanyAddressStepInput = {
  company_id: string
  address_id: string
}

// Deleting the default leaves the company with no default of that type until
// another address is made the default.
export const deleteCompanyAddressStep = createStep(
  "delete-company-address",
  async ({ company_id, address_id }: DeleteCompanyAddressStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await retrieveCompanyAddress(companies, company_id, address_id)
    await companies.softDeleteCompanyAddresses(address_id)

    return new StepResponse({ id: address_id }, address_id)
  },
  async (addressId, { container }) => {
    if (!addressId) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.restoreCompanyAddresses(addressId)
  }
)
