import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { queryQuote } from "../../../../quotes/query-quotes"
import {
  adminQuoteFields,
  type AdminQuoteResponse,
} from "../../../projections/quote"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ quote: AdminQuoteResponse }>
) {
  const quote = await queryQuote<AdminQuoteResponse>(
    req.scope,
    req.params.id,
    adminQuoteFields
  )

  res.status(200).json({ quote })
}
