import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { queryQuote } from "../../../../../quotes/query-quotes"
import { merchantSendQuoteWorkflow } from "../../../../../workflows/merchant-send-quote"
import {
  adminQuoteFields,
  type AdminQuoteResponse,
} from "../../../../projections/quote"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ quote: AdminQuoteResponse }>
) {
  await merchantSendQuoteWorkflow(req.scope).run({
    input: { quote_id: req.params.id, user_id: req.auth_context.actor_id },
  })
  const quote = await queryQuote<AdminQuoteResponse>(
    req.scope,
    req.params.id,
    adminQuoteFields
  )

  res.status(200).json({ quote })
}
