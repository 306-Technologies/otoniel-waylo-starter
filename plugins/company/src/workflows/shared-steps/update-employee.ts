import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { CompanyRole, EmployeeStatus } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../../modules/company"
import type CompanyModuleService from "../../modules/company/service"

export type UpdateEmployeeStepInput = {
  id: string
  role?: CompanyRole
  status?: EmployeeStatus
}

export const updateEmployeeStep = createStep(
  "update-employee",
  async (input: UpdateEmployeeStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const previous = await companies.retrieveEmployee(input.id, {
      select: ["id", "role", "status"],
    })
    const employee = await companies.updateEmployees(input)

    return new StepResponse(employee, {
      id: previous.id,
      role: previous.role,
      status: previous.status,
    })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.updateEmployees(previous)
  }
)
