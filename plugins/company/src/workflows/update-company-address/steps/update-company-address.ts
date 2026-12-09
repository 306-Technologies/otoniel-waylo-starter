import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { retrieveCompanyAddress } from "../../../companies/retrieve-company-address"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"
import type { UpdateCompanyAddress } from "../../../schemas/addresses"

export type UpdateCompanyAddressStepInput = {
  company_id: string
  address_id: string
  update: UpdateCompanyAddress
}

export const updateCompanyAddressStep = createStep(
  "update-company-address",
  async (
    { company_id, address_id, update }: UpdateCompanyAddressStepInput,
    { container }
  ) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const previous = await retrieveCompanyAddress(
      companies,
      company_id,
      address_id
    )
    const updated = await companies.updateCompanyAddresses({
      id: address_id,
      ...update,
    })

    return new StepResponse(updated, previous)
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.updateCompanyAddresses({
      id: previous.id,
      type: previous.type,
      is_default: previous.is_default,
      first_name: previous.first_name,
      last_name: previous.last_name,
      company: previous.company,
      address_1: previous.address_1,
      address_2: previous.address_2,
      city: previous.city,
      province: previous.province,
      postal_code: previous.postal_code,
      country_code: previous.country_code,
      phone: previous.phone,
      metadata: previous.metadata,
    })
  }
)
