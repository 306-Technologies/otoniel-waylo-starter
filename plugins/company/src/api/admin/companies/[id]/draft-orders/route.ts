import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { notSalesRepError } from "../../../../../errors"
import type { AdminCreateCompanyDraftOrder } from "../../../../../schemas/draft-orders"
import { createCompanyDraftOrderWorkflow } from "../../../../../workflows/create-company-draft-order"
import {
  toCompanyDraftOrder,
  type CompanyDraftOrderResponse,
} from "../../../../projections/company-draft-order"

export async function POST(
  req: AuthenticatedMedusaRequest<AdminCreateCompanyDraftOrder>,
  res: MedusaResponse<{ draft_order: CompanyDraftOrderResponse }>
) {
  // Secret API keys aren't users, so they can't be a company's sales rep.
  if (req.auth_context.actor_type !== "user") {
    throw notSalesRepError()
  }

  const { result } = await createCompanyDraftOrderWorkflow(req.scope).run({
    input: {
      ...req.validatedBody,
      company_id: req.params.id,
      sales_rep_id: req.auth_context.actor_id,
    },
  })

  res.status(201).json({ draft_order: toCompanyDraftOrder(result) })
}
