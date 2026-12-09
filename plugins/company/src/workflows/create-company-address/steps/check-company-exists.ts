import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

// Not found for an unknown or deleted company. Read-only, so no compensation.
export const checkCompanyExistsStep = createStep(
  "check-company-exists",
  async (input: { company_id: string }, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.retrieveCompany(input.company_id, { select: ["id"] })

    return new StepResponse(undefined)
  }
)
