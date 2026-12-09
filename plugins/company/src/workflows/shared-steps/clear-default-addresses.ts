import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  clearOtherDefaults,
  restoreDefaults,
} from "../../companies/retrieve-company-address"
import { COMPANY_MODULE } from "../../modules/company"
import type CompanyModuleService from "../../modules/company/service"

export type ClearDefaultAddressesStepInput = {
  company_id: string
  type: "billing" | "shipping"
  except_id?: string
}

// Frees the company's default slot for this type before another address takes
// it. Its own step, so a failure in the next step restores the old default:
// Medusa compensates finished steps only, never the step that threw.
export const clearDefaultAddressesStep = createStep(
  "clear-default-addresses",
  async (input: ClearDefaultAddressesStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const cleared = await clearOtherDefaults(
      companies,
      input.company_id,
      input.type,
      input.except_id
    )

    return new StepResponse(cleared, cleared)
  },
  async (cleared, { container }) => {
    if (!cleared?.length) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await restoreDefaults(companies, cleared)
  }
)
