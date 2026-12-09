import { defineLink } from "@medusajs/framework/utils"
import UserModule from "@medusajs/medusa/user"
import QuoteModule from "../modules/quote"

// Read-only, stored as quote_message.admin_id: a merchant's message.
export default defineLink(
  { linkable: QuoteModule.linkable.quoteMessage, field: "admin_id" },
  { linkable: UserModule.linkable.user, alias: "admin" },
  { readOnly: true },
)
