import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export type DeleteSpendingLimitStepInput = {
  employee_id: string
  currency_code: string
}

export const deleteSpendingLimitStep = createStep(
  "delete-spending-limit",
  async (input: DeleteSpendingLimitStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const [limit] = await companies.listSpendingLimits(
      { employee: { id: input.employee_id }, currency_code: input.currency_code },
      { select: ["id"], take: 1 }
    )

    if (!limit) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Employee ${input.employee_id} has no spending limit in ${input.currency_code}`
      )
    }

    await companies.softDeleteSpendingLimits(limit.id)

    return new StepResponse({ id: limit.id }, limit.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.restoreSpendingLimits(id)
  }
)
