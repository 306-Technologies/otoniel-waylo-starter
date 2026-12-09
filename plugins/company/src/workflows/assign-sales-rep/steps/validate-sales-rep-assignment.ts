import type { IUserModuleService } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export type AssignSalesRepInput = {
  company_id: string
  user_id: string
}

// Read-only, so no compensation. The unique index still rejects a racing
// second assignment.
export const validateSalesRepAssignmentStep = createStep(
  "validate-sales-rep-assignment",
  async (input: AssignSalesRepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const users = container.resolve<IUserModuleService>(Modules.USER)
    await companies.retrieveCompany(input.company_id, { select: ["id"] })
    await users.retrieveUser(input.user_id, { select: ["id"] })
    const [existing] = await companies.listSalesRepAssignments(
      { company_id: input.company_id, user_id: input.user_id },
      { select: ["id"], take: 1 }
    )

    if (existing) {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        "This user is already a sales rep for this company."
      )
    }

    return new StepResponse(undefined)
  }
)
