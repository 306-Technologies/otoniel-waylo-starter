import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { assertCompanyPermission } from "../../../../../../../../membership/assert-company-permission"
import { getRequestMembership } from "../../../../../../../../membership/request-membership"
import { deleteSpendingLimitWorkflow } from "../../../../../../../../workflows/delete-spending-limit"

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "spending_limit"; deleted: true }>
) {
  const { company_id } = assertCompanyPermission(getRequestMembership(req), {
    permission: "manage_employees",
    requireActiveCompany: true,
  })
  const { result } = await deleteSpendingLimitWorkflow(req.scope).run({
    input: {
      company_id,
      employee_id: req.params.id,
      currency_code: req.params.currency_code,
      actor_customer_id: req.auth_context.actor_id,
    },
  })

  res.status(200).json({ id: result.id, object: "spending_limit", deleted: true })
}
