import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { ApprovalRequest } from "@waylo-commerce/types"
import type { DecideApprovalRequest } from "../../../../../schemas/approvals"
import { decideApprovalRequestWorkflow } from "../../../../../workflows/decide-approval-request"
import { retrieveApprovalRequest } from "../../../../projections/approval-request"

// The workflow checks the `approve` permission, the company, and the
// self-approval rule from the caller's customer id.
export async function POST(
  req: AuthenticatedMedusaRequest<DecideApprovalRequest>,
  res: MedusaResponse<{ approval_request: ApprovalRequest }>
) {
  await decideApprovalRequestWorkflow(req.scope).run({
    input: {
      approval_request_id: req.params.id,
      customer_id: req.auth_context.actor_id,
      ...req.validatedBody,
    },
  })

  res.status(200).json({
    approval_request: await retrieveApprovalRequest(req.scope, {
      id: req.params.id,
    }),
  })
}
