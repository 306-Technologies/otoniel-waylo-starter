import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { assertCompanyPermission } from "@waylo-commerce/company/membership"
import { queryQuote, queryQuotes } from "../../../quotes/query-quotes"
import { visibleQuoteFilters } from "../../../quotes/quote-visibility"
import { getRequestMembership } from "../../../quotes/request-membership"
import type { CreateQuote, ListQuotesQuery } from "../../../schemas/quotes"
import { createRequestForQuoteWorkflow } from "../../../workflows/create-request-for-quote"
import {
  storeQuoteFields,
  storeQuoteListFields,
  type StoreQuoteResponse,
} from "../../projections/quote"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListQuotesQuery>,
  res: MedusaResponse<{
    quotes: StoreQuoteResponse[]
    count: number
    limit: number
    offset: number
  }>
) {
  const membership = assertCompanyPermission(getRequestMembership(req), {
    permission: "any",
    requireActiveCompany: false,
  })
  const { skip = 0, take, order } = req.queryConfig.pagination
  const { quotes, count } = await queryQuotes<StoreQuoteResponse>(
    req.scope,
    storeQuoteListFields,
    {
      ...req.filterableFields,
      ...visibleQuoteFilters(membership, req.auth_context.actor_id),
    },
    { skip, take, order }
  )

  res.status(200).json({ quotes, count, limit: take ?? quotes.length, offset: skip })
}

export async function POST(
  req: AuthenticatedMedusaRequest<CreateQuote>,
  res: MedusaResponse<{ quote: StoreQuoteResponse }>
) {
  const { result } = await createRequestForQuoteWorkflow(req.scope).run({
    input: { ...req.validatedBody, customer_id: req.auth_context.actor_id },
  })
  const quote = await queryQuote<StoreQuoteResponse>(
    req.scope,
    result.quote.id,
    storeQuoteFields
  )

  res.status(201).json({ quote })
}
