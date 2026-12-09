import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { ListEmployeesQuery } from "../../../../../schemas/employees"
import { assertCompanyPermission } from "../../../../../membership/assert-company-permission"
import { getRequestMembership } from "../../../../../membership/request-membership"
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
  // The route middleware already checked manage_employees; this narrows the
  // membership to non-null for the company id.
  const membership = assertCompanyPermission(getRequestMembership(req), {
    permission: "manage_employees",
    requireActiveCompany: false,
  })
  const { skip = 0, take = 20, order } = req.queryConfig.pagination
  const { employees, count } = await listEmployees(
    req.scope,
    { company_id: membership.company_id, ...req.validatedQuery },
    { skip, take, order }
  )

  res.status(200).json({ employees, count, limit: take, offset: skip })
}
