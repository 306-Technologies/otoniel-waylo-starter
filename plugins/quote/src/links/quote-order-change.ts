import { defineLink } from "@medusajs/framework/utils"
import OrderModule from "@medusajs/medusa/order"
import QuoteModule from "../modules/quote"

// Read-only, stored as quote.order_change_id: the edit holding the
// merchant's changes.
export default defineLink(
  { linkable: QuoteModule.linkable.quote, field: "order_change_id" },
  { linkable: OrderModule.linkable.orderChange, alias: "order_change" },
  { readOnly: true },
)
