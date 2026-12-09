import { defineLink } from "@medusajs/framework/utils"
import OrderModule from "@medusajs/medusa/order"
import QuoteModule from "../modules/quote"

// Read-only, stored as quote.draft_order_id. Replaces the starter's
// setCustomLink. The draft order becomes the placed order on acceptance,
// with the same id.
export default defineLink(
  { linkable: QuoteModule.linkable.quote, field: "draft_order_id" },
  { linkable: OrderModule.linkable.order, alias: "draft_order" },
  { readOnly: true },
)
