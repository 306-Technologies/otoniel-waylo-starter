import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { EmployeeSpending } from "@waylo-commerce/types"
import { assertCompanyPermission } from "../../../../../membership/assert-company-permission"
import { getRequestMembership } from "../../../../../membership/request-membership"
import type { GetSpendingQuery } from "../../../../../schemas/spending"
import { getEmployeeSpending } from "../../../../../spending/get-employee-spending"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, GetSpendingQuery>,
  res: MedusaResponse<{ spending: EmployeeSpending }>
) {
  const membership = assertCompanyPermission(getRequestMembership(req), {
    permission: "any",
    requireActiveCompany: false,
  })
  const { spending } = await getEmployeeSpending(req.scope, {
    company_id: membership.company_id,
    employee_id: membership.employee_id,
    customer_id: req.auth_context.actor_id,
    currency_code: req.validatedQuery.currency_code,
  })

  res.status(200).json({ spending })
}
