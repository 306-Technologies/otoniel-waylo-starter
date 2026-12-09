import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { ApprovalRequest } from "@waylo-commerce/types"
import { requestCartApprovalWorkflow } from "../../../../../workflows/request-cart-approval"
import { retrieveApprovalRequest } from "../../../../projections/approval-request"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ approval_request: ApprovalRequest }>
) {
  const { result } = await requestCartApprovalWorkflow(req.scope).run({
    input: { cart_id: req.params.id, customer_id: req.auth_context.actor_id },
  })

  res.status(201).json({
    approval_request: await retrieveApprovalRequest(req.scope, { id: result.id }),
  })
}
