import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export type RemoveSalesRepInput = {
  company_id: string
  user_id: string
}

// A hard delete: the company's soft-delete cascade restores every
// soft-deleted assignment, which would bring removed reps back.
export const deleteSalesRepAssignmentStep = createStep(
  "delete-sales-rep-assignment",
  async ({ company_id, user_id }: RemoveSalesRepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const [assignment] = await companies.listSalesRepAssignments(
      { company_id, user_id },
      { select: ["id"], take: 1 }
    )

    if (!assignment) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `User ${user_id} is not a sales rep for company ${company_id}`
      )
    }

    await companies.deleteSalesRepAssignments(assignment.id)

    return new StepResponse(
      { id: assignment.id },
      { id: assignment.id, company_id, user_id }
    )
  },
  async (removed, { container }) => {
    if (!removed) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.createSalesRepAssignments(removed)
  }
)
