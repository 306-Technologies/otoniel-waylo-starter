import type {
  AdminOrder,
  AdminOrderPreview,
  PaginatedResponse,
} from "@medusajs/types"
import type { StoreApiComponents } from "@waylo-commerce/types"

type Schemas = StoreApiComponents["schemas"]

export type QuoteStatus = Schemas["QuoteStatus"]
export type QuoteMessage = Schemas["QuoteMessage"]

// The contract leaves the draft order open (native order fields), so the
// screens read it with Medusa's own order types.
export type StoreQuote = Omit<Schemas["Quote"], "draft_order"> & {
  draft_order: AdminOrder
}

export type StoreQuoteResponse = {
  quote: StoreQuote
}

export type StoreQuotesResponse = PaginatedResponse<{
  quotes: StoreQuote[]
}>

export type StoreQuotePreviewResponse = {
  quote: StoreQuote & {
    order_preview: AdminOrderPreview
  }
}

export type StoreCreateQuote = Schemas["StoreCreateQuote"]

export type StoreCreateQuoteMessage = Schemas["CreateQuoteMessage"]

export type QuoteFilterParams = {
  status?: QuoteStatus | QuoteStatus[]
  limit?: number
  offset?: number
}
