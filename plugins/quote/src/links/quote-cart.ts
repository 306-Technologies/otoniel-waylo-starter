import { defineLink } from "@medusajs/framework/utils"
import CartModule from "@medusajs/medusa/cart"
import QuoteModule from "../modules/quote"

// Read-only, stored as quote.cart_id: the cart the quote was requested from.
export default defineLink(
  { linkable: QuoteModule.linkable.quote, field: "cart_id" },
  CartModule.linkable.cart,
  { readOnly: true },
)
