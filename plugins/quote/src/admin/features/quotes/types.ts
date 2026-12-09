import type { HttpTypes } from "@medusajs/framework/types"
import type {
  AdminApiComponents,
  AdminApiOperations,
} from "@waylo-commerce/types"

type Schemas = AdminApiComponents["schemas"]

export type AdminQuote = Schemas["Quote"]
export type QuoteStatus = Schemas["QuoteStatus"]
export type QuoteOrderItem = Schemas["QuoteOrderItem"]
export type CreateQuoteMessageBody = Schemas["CreateQuoteMessage"]

export type ListQuotesQuery = NonNullable<
  AdminApiOperations["adminListQuotes"]["parameters"]["query"]
>
export type ListQuotesResponse =
  AdminApiOperations["adminListQuotes"]["responses"]["200"]["content"]["application/json"]
export type QuoteResponse = { quote: AdminQuote }

export type QuotePreview = HttpTypes.AdminOrderPreview
export type QuotePreviewItem = QuotePreview["items"][number]
export type AddQuoteItemsBody = HttpTypes.AdminAddOrderEditItems
// Medusa's order edit item routes accept unit_price; the SDK type omits it.
export type UpdateQuoteItemBody = HttpTypes.AdminUpdateOrderEditItem & {
  unit_price?: number | null
}
export type OrderEditPreviewResponse = HttpTypes.AdminOrderEditPreviewResponse
