import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { deleteSpendingLimitWorkflow } from "../../../../../../../../workflows/delete-spending-limit"

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "spending_limit"; deleted: true }>
) {
  const { result } = await deleteSpendingLimitWorkflow(req.scope).run({
    input: {
      company_id: req.params.id,
      employee_id: req.params.employee_id,
      currency_code: req.params.currency_code,
    },
  })

  res.status(200).json({ id: result.id, object: "spending_limit", deleted: true })
}
