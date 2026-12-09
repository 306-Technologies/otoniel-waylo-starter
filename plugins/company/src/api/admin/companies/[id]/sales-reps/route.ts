import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { COMPANY_MODULE } from "../../../../../modules/company"
import type CompanyModuleService from "../../../../../modules/company/service"
import type {
  AdminCreateSalesRepAssignment,
  ListSalesRepsQuery,
} from "../../../../../schemas/sales-reps"
import { assignSalesRepWorkflow } from "../../../../../workflows/assign-sales-rep"
import {
  listSalesRepAssignments,
  readSalesRepAssignmentAfterWrite,
  type SalesRepAssignmentResponse,
} from "../../../../projections/sales-rep-assignment"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListSalesRepsQuery>,
  res: MedusaResponse<{
    sales_reps: SalesRepAssignmentResponse[]
    count: number
    limit: number
    offset: number
  }>
) {
  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  const { skip = 0, take = 20, order } = req.queryConfig.pagination
  // Not found for an unknown company, rather than an empty list.
  await companies.retrieveCompany(req.params.id, { select: ["id"] })
  const { sales_reps, count } = await listSalesRepAssignments(
    req.scope,
    { company_id: req.params.id },
    { skip, take, order }
  )

  res.status(200).json({ sales_reps, count, limit: take, offset: skip })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminCreateSalesRepAssignment>,
  res: MedusaResponse<{ sales_rep: SalesRepAssignmentResponse }>
) {
  const { result } = await assignSalesRepWorkflow(req.scope).run({
    input: { company_id: req.params.id, user_id: req.validatedBody.user_id },
  })

  res.status(201).json({
    sales_rep: await readSalesRepAssignmentAfterWrite(
      req.scope,
      req.params.id,
      result.id
    ),
  })
}
