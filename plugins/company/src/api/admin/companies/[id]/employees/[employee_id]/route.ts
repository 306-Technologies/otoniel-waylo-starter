import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import type { UpdateEmployee } from "../../../../../../schemas/employees"
import { removeEmployeeWorkflow } from "../../../../../../workflows/remove-employee"
import { updateEmployeeRoleWorkflow } from "../../../../../../workflows/update-employee-role"
import {
  listEmployees,
  type EmployeeResponse,
} from "../../../../../projections/employee"

export async function POST(
  req: AuthenticatedMedusaRequest<UpdateEmployee>,
  res: MedusaResponse<{ employee: EmployeeResponse }>
) {
  await updateEmployeeRoleWorkflow(req.scope).run({
    input: {
      company_id: req.params.id,
      employee_id: req.params.employee_id,
      role: req.validatedBody.role,
    },
  })
  const {
    employees: [employee],
  } = await listEmployees(
    req.scope,
    { company_id: req.params.id, id: req.params.employee_id },
    { skip: 0, take: 1 }
  )

  if (!employee) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Employee ${req.params.employee_id} was updated but could not be read back`
    )
  }

  res.status(200).json({ employee })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "employee"; deleted: true }>
) {
  const { result } = await removeEmployeeWorkflow(req.scope).run({
    input: { company_id: req.params.id, employee_id: req.params.employee_id },
  })

  res.status(200).json({ id: result.id, object: "employee", deleted: true })
}
