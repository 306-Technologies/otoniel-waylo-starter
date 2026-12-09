import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { queryQuote } from "../../../../../quotes/query-quotes"
import { customerAcceptQuoteWorkflow } from "../../../../../workflows/customer-accept-quote"
import {
  storeQuoteFields,
  type StoreQuoteResponse,
} from "../../../../projections/quote"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ quote: StoreQuoteResponse }>
) {
  await customerAcceptQuoteWorkflow(req.scope).run({
    input: { quote_id: req.params.id, customer_id: req.auth_context.actor_id },
  })
  const quote = await queryQuote<StoreQuoteResponse>(
    req.scope,
    req.params.id,
    storeQuoteFields
  )

  res.status(200).json({ quote })
}
