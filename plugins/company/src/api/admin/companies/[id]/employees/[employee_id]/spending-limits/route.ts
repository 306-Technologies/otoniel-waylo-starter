import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { SetSpendingLimit } from "../../../../../../../schemas/spending"
import { setSpendingLimitWorkflow } from "../../../../../../../workflows/set-spending-limit"
import {
  readEmployeeAfterWrite,
  type EmployeeResponse,
} from "../../../../../../projections/employee"

export async function POST(
  req: AuthenticatedMedusaRequest<SetSpendingLimit>,
  res: MedusaResponse<{ employee: EmployeeResponse }>
) {
  await setSpendingLimitWorkflow(req.scope).run({
    input: {
      company_id: req.params.id,
      employee_id: req.params.employee_id,
      ...req.validatedBody,
    },
  })

  res.status(200).json({
    employee: await readEmployeeAfterWrite(
      req.scope,
      req.params.id,
      req.params.employee_id
    ),
  })
}
