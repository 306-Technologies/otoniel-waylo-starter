import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

type RemovedAssignment = { id: string; company_id: string; user_id: string }

// Includes assignments of soft-deleted companies, or restoring the company
// would bring them back. Compensation recreates only the live ones.
export const deleteUserSalesRepAssignmentsStep = createStep(
  "delete-user-sales-rep-assignments",
  async (input: { user_id: string }, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const rows = await companies.listSalesRepAssignments(
      { user_id: input.user_id },
      { select: ["id", "company_id", "user_id", "deleted_at"], withDeleted: true }
    )
    const ids = rows.map((row) => row.id)
    const live: RemovedAssignment[] = rows
      .filter((row) => !row.deleted_at)
      .map((row) => ({
        id: row.id,
        company_id: row.company_id,
        user_id: row.user_id,
      }))

    if (ids.length) {
      await companies.deleteSalesRepAssignments(ids)
    }

    return new StepResponse(ids, live)
  },
  async (live, { container }) => {
    if (!live?.length) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.createSalesRepAssignments(live)
  }
)
