import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { invalidStatusTransitionError } from "../../../errors"
import {
  isAllowedStatusChange,
  isApproval,
} from "../../../companies/status-transitions"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"
import type { AdminUpdateCompany } from "../../../schemas/companies"

export type ValidateCompanyUpdateStepInput = {
  id: string
  update: AdminUpdateCompany
}

// Checks the status change and works out what else the update implies.
// Read-only, so no compensation.
export const validateCompanyUpdateStep = createStep(
  "validate-company-update",
  async (input: ValidateCompanyUpdateStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const company = await companies.retrieveCompany(input.id)
    const nextStatus = input.update.status ?? company.status

    if (!isAllowedStatusChange(company.status, nextStatus)) {
      throw invalidStatusTransitionError(company.status, nextStatus)
    }

    return new StepResponse({
      customer_group_id: company.customer_group_id,
      approved: isApproval(company.status, nextStatus),
      renamed: Boolean(input.update.name && input.update.name !== company.name),
    })
  }
)
