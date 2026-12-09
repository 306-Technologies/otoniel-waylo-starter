import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { queryQuote } from "../../../../../quotes/query-quotes"
import type { CreateQuoteMessage } from "../../../../../schemas/quotes"
import { storeCreateQuoteMessageWorkflow } from "../../../../../workflows/create-quote-message"
import {
  storeQuoteFields,
  type StoreQuoteResponse,
} from "../../../../projections/quote"

export async function POST(
  req: AuthenticatedMedusaRequest<CreateQuoteMessage>,
  res: MedusaResponse<{ quote: StoreQuoteResponse }>
) {
  await storeCreateQuoteMessageWorkflow(req.scope).run({
    input: {
      ...req.validatedBody,
      quote_id: req.params.id,
      customer_id: req.auth_context.actor_id,
    },
  })
  const quote = await queryQuote<StoreQuoteResponse>(
    req.scope,
    req.params.id,
    storeQuoteFields
  )

  res.status(201).json({ quote })
}
