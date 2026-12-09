import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import type { UpdateEmployee } from "../../../../../../schemas/employees"
import { assertCompanyPermission } from "../../../../../../membership/assert-company-permission"
import { getRequestMembership } from "../../../../../../membership/request-membership"
import { removeEmployeeWorkflow } from "../../../../../../workflows/remove-employee"
import { updateEmployeeRoleWorkflow } from "../../../../../../workflows/update-employee-role"
import {
  listEmployees,
  type EmployeeResponse,
} from "../../../../../projections/employee"

// The workflows re-check the caller's permission and the owner rules from
// actor_customer_id, so the rules hold even if this route is bypassed.
function callerCompanyId(req: AuthenticatedMedusaRequest) {
  return assertCompanyPermission(getRequestMembership(req), {
    permission: "manage_employees",
    requireActiveCompany: true,
  }).company_id
}

export async function POST(
  req: AuthenticatedMedusaRequest<UpdateEmployee>,
  res: MedusaResponse<{ employee: EmployeeResponse }>
) {
  const companyId = callerCompanyId(req)
  await updateEmployeeRoleWorkflow(req.scope).run({
    input: {
      company_id: companyId,
      employee_id: req.params.id,
      role: req.validatedBody.role,
      actor_customer_id: req.auth_context.actor_id,
    },
  })
  const {
    employees: [employee],
  } = await listEmployees(
    req.scope,
    { company_id: companyId, id: req.params.id },
    { skip: 0, take: 1 }
  )

  if (!employee) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Employee ${req.params.id} was updated but could not be read back`
    )
  }

  res.status(200).json({ employee })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "employee"; deleted: true }>
) {
  const { result } = await removeEmployeeWorkflow(req.scope).run({
    input: {
      company_id: callerCompanyId(req),
      employee_id: req.params.id,
      actor_customer_id: req.auth_context.actor_id,
    },
  })

  res.status(200).json({ id: result.id, object: "employee", deleted: true })
}
