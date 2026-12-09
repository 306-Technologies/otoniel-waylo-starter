import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { assertCompanyPermission } from "../../../../../../../membership/assert-company-permission"
import { getRequestMembership } from "../../../../../../../membership/request-membership"
import type { SetSpendingLimit } from "../../../../../../../schemas/spending"
import { setSpendingLimitWorkflow } from "../../../../../../../workflows/set-spending-limit"
import {
  readEmployeeAfterWrite,
  type EmployeeResponse,
} from "../../../../../../projections/employee"

// The workflow re-checks the permission and owner rules from
// actor_customer_id, so they hold even if this route is bypassed.
export async function POST(
  req: AuthenticatedMedusaRequest<SetSpendingLimit>,
  res: MedusaResponse<{ employee: EmployeeResponse }>
) {
  const { company_id } = assertCompanyPermission(getRequestMembership(req), {
    permission: "manage_employees",
    requireActiveCompany: true,
  })

  await setSpendingLimitWorkflow(req.scope).run({
    input: {
      company_id,
      employee_id: req.params.id,
      actor_customer_id: req.auth_context.actor_id,
      ...req.validatedBody,
    },
  })

  res.status(200).json({
    employee: await readEmployeeAfterWrite(req.scope, company_id, req.params.id),
  })
}
