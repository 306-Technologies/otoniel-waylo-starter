import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { EmployeeStatus } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

// Sets employees to `removed`. They stay as rows so order history keeps them.
export const removeEmployeesStep = createStep(
  "remove-employees",
  async (ids: string[], { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)

    if (!ids.length) {
      return new StepResponse([], [])
    }

    const previous = await companies.listEmployees(
      { id: ids },
      { select: ["id", "status"] }
    )
    await companies.updateEmployees(
      ids.map((id) => ({ id, status: "removed" as const }))
    )

    return new StepResponse(
      ids,
      previous.map(({ id, status }) => ({ id, status }))
    )
  },
  async (
    previous: { id: string; status: EmployeeStatus }[] | undefined,
    { container }
  ) => {
    if (!previous?.length) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.updateEmployees(previous)
  }
)
