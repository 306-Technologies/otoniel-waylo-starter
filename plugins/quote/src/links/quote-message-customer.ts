import { defineLink } from "@medusajs/framework/utils"
import CustomerModule from "@medusajs/medusa/customer"
import QuoteModule from "../modules/quote"

// Read-only, stored as quote_message.customer_id: a buyer's message.
export default defineLink(
  { linkable: QuoteModule.linkable.quoteMessage, field: "customer_id" },
  CustomerModule.linkable.customer,
  { readOnly: true },
)
