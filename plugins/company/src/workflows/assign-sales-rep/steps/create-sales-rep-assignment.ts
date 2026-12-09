import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"
import type { AssignSalesRepInput } from "./validate-sales-rep-assignment"

export const createSalesRepAssignmentStep = createStep(
  "create-sales-rep-assignment",
  async (input: AssignSalesRepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const created = await companies.createSalesRepAssignments(input)

    return new StepResponse(created, created.id)
  },
  async (assignmentId, { container }) => {
    if (!assignmentId) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.deleteSalesRepAssignments(assignmentId)
  }
)
