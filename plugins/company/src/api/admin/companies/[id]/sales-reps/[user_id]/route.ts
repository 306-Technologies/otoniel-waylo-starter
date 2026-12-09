import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { removeSalesRepWorkflow } from "../../../../../../workflows/remove-sales-rep"

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{
    id: string
    object: "sales_rep_assignment"
    deleted: true
  }>
) {
  const { result } = await removeSalesRepWorkflow(req.scope).run({
    input: { company_id: req.params.id, user_id: req.params.user_id },
  })

  res
    .status(200)
    .json({ id: result.id, object: "sales_rep_assignment", deleted: true })
}
