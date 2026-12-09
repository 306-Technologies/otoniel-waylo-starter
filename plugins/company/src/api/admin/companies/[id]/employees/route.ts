import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { COMPANY_MODULE } from "../../../../../modules/company"
import type CompanyModuleService from "../../../../../modules/company/service"
import type {
  AdminCreateEmployee,
  ListEmployeesQuery,
} from "../../../../../schemas/employees"
import { addEmployeeWorkflow } from "../../../../../workflows/add-employee"
import {
  listEmployees,
  type EmployeeResponse,
} from "../../../../projections/employee"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListEmployeesQuery>,
  res: MedusaResponse<{
    employees: EmployeeResponse[]
    count: number
    limit: number
    offset: number
  }>
) {
  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  const { skip = 0, take = 20, order } = req.queryConfig.pagination
  // Not found for an unknown company, rather than an empty list.
  await companies.retrieveCompany(req.params.id, { select: ["id"] })
  const { employees, count } = await listEmployees(
    req.scope,
    { company_id: req.params.id, ...req.validatedQuery },
    { skip, take, order }
  )

  res.status(200).json({ employees, count, limit: take, offset: skip })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminCreateEmployee>,
  res: MedusaResponse<{ employee: EmployeeResponse }>
) {
  const { result } = await addEmployeeWorkflow(req.scope).run({
    input: { company_id: req.params.id, ...req.validatedBody },
  })
  const {
    employees: [employee],
  } = await listEmployees(
    req.scope,
    { company_id: req.params.id, id: result.id },
    { skip: 0, take: 1 }
  )

  if (!employee) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Employee ${result.id} was created but could not be read back`
    )
  }

  res.status(201).json({ employee })
}
