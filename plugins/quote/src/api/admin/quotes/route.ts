import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { queryQuotes } from "../../../quotes/query-quotes"
import type { AdminListQuotesQuery } from "../../../schemas/quotes"
import {
  adminQuoteFields,
  type AdminQuoteResponse,
} from "../../projections/quote"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, AdminListQuotesQuery>,
  res: MedusaResponse<{
    quotes: AdminQuoteResponse[]
    count: number
    limit: number
    offset: number
  }>
) {
  const { skip = 0, take, order } = req.queryConfig.pagination
  const { quotes, count } = await queryQuotes<AdminQuoteResponse>(
    req.scope,
    adminQuoteFields,
    req.filterableFields,
    { skip, take, order }
  )

  res.status(200).json({ quotes, count, limit: take ?? quotes.length, offset: skip })
}
