import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { queryQuote } from "../../../../../quotes/query-quotes"
import type { CreateQuoteMessage } from "../../../../../schemas/quotes"
import { createQuoteMessageWorkflow } from "../../../../../workflows/create-quote-message"
import {
  adminQuoteFields,
  type AdminQuoteResponse,
} from "../../../../projections/quote"

export async function POST(
  req: AuthenticatedMedusaRequest<CreateQuoteMessage>,
  res: MedusaResponse<{ quote: AdminQuoteResponse }>
) {
  await createQuoteMessageWorkflow(req.scope).run({
    input: {
      ...req.validatedBody,
      quote_id: req.params.id,
      admin_id: req.auth_context.actor_id,
    },
  })
  const quote = await queryQuote<AdminQuoteResponse>(
    req.scope,
    req.params.id,
    adminQuoteFields
  )

  res.status(201).json({ quote })
}
