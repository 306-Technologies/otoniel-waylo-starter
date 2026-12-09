import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { IOrderModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { assertCompanyPermission } from "@waylo-commerce/company/membership"
import { queryQuote } from "../../../../../quotes/query-quotes"
import { visibleQuoteFilters } from "../../../../../quotes/quote-visibility"
import { getRequestMembership } from "../../../../../quotes/request-membership"
import {
  storeQuoteFields,
  toQuoteOrderPreview,
  type StoreQuotePreviewResponse,
  type StoreQuoteResponse,
} from "../../../../projections/quote"

// From the B2B Starter. An edit that was never sent (the merchant still has
// the quote, or rejected it unsent) may hold unsent prices, so the buyer sees
// the draft order without it.
export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ quote: StoreQuotePreviewResponse }>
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
  const orders = req.scope.resolve<IOrderModuleService>(Modules.ORDER)
  const orderPreview: StoreQuotePreviewResponse["order_preview"] =
    quote.status === "pending_merchant" ||
    (quote.status === "merchant_rejected" && !quote.expires_at)
      ? quote.draft_order
      : toQuoteOrderPreview(
          await orders.previewOrderChange(quote.draft_order_id)
        )

  res.status(200).json({ quote: { ...quote, order_preview: orderPreview } })
}
