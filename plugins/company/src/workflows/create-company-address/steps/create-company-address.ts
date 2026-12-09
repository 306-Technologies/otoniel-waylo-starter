import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"
import type { CreateCompanyAddress } from "../../../schemas/addresses"

export type CreateCompanyAddressStepInput = {
  company_id: string
  address: CreateCompanyAddress
}

export const createCompanyAddressStep = createStep(
  "create-company-address",
  async ({ company_id, address }: CreateCompanyAddressStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const created = await companies.createCompanyAddresses({
      ...address,
      company_id,
    })

    return new StepResponse(created, created.id)
  },
  async (addressId, { container }) => {
    if (!addressId) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.deleteCompanyAddresses(addressId)
  }
)
