import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { assertCompanyPermission } from "@waylo-commerce/company/membership"
import { queryQuote } from "../../../../quotes/query-quotes"
import { visibleQuoteFilters } from "../../../../quotes/quote-visibility"
import { getRequestMembership } from "../../../../quotes/request-membership"
import {
  storeQuoteFields,
  type StoreQuoteResponse,
} from "../../../projections/quote"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ quote: StoreQuoteResponse }>
) {
  const membership = assertCompanyPermission(getRequestMembership(req), {
    permission: "any",
    requireActiveCompany: false,
  })
  const quote = await queryQuote<StoreQuoteResponse>(
    req.scope,
    req.params.id,
    storeQuoteFields,
    visibleQuoteFilters(membership, req.auth_context.actor_id)
  )

  res.status(200).json({ quote })
}
