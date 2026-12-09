import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { CompanyRole } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export const createEmployeeStep = createStep(
  "create-employee",
  async (
    input: { company_id: string; customer_id: string; role: CompanyRole },
    { container }
  ) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const employee = await companies.createEmployees(input)

    return new StepResponse(employee, employee.id)
  },
  async (employeeId, { container }) => {
    if (!employeeId) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.deleteEmployees(employeeId)
  }
)
