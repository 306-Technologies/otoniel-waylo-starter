import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { retrieveCompanyAddress } from "../../../companies/retrieve-company-address"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"
import type { UpdateCompanyAddressStepInput } from "./update-company-address"

// Checks the address belongs to the company and works out whether it takes a
// default slot: becoming the default, or a default moving to the other type.
// Read-only, so no compensation.
export const planCompanyAddressUpdateStep = createStep(
  "plan-company-address-update",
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
    const type = update.type ?? previous.type
    const isDefault = update.is_default ?? previous.is_default

    return new StepResponse({
      type,
      takes_default_slot:
        isDefault && (!previous.is_default || type !== previous.type),
    })
  }
)
