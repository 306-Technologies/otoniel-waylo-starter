import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { ApprovalRequest } from "@waylo-commerce/types"
import { retrieveApprovalRequest } from "../../../projections/approval-request"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ approval_request: ApprovalRequest }>
) {
  res.status(200).json({
    approval_request: await retrieveApprovalRequest(req.scope, {
      id: req.params.id,
    }),
  })
}
