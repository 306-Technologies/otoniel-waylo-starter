import { model } from "@medusajs/framework/utils"
import type { QuoteStatus } from "@waylo-commerce/types"
import QuoteMessage from "./quote-message"

const STATUSES: QuoteStatus[] = [
  "pending_merchant",
  "pending_customer",
  "accepted",
  "customer_rejected",
  "merchant_rejected",
  "expired",
]

// From the B2B Starter's quote model, plus the company, expiry, and
// acceptance time (ADR 0006). The quote's lines live on the draft order and
// its order change.
const Quote = model
  .define("quote", {
    id: model.id({ prefix: "quo" }).primaryKey(),
    status: model.enum(STATUSES).default("pending_merchant"),
    company_id: model.text(),
    customer_id: model.text(),
    draft_order_id: model.text(),
    order_change_id: model.text(),
    cart_id: model.text(),
    expires_at: model.dateTime().nullable(),
    accepted_at: model.dateTime().nullable(),
    messages: model.hasMany(() => QuoteMessage, { mappedBy: "quote" }),
  })
  .cascades({ delete: ["messages"] })
  .indexes([
    {
      name: "IDX_quote_cart_id_unique",
      on: ["cart_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
    {
      name: "IDX_quote_draft_order_id_unique",
      on: ["draft_order_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
    { on: ["company_id"], where: "deleted_at IS NULL" },
    { on: ["customer_id"], where: "deleted_at IS NULL" },
    { on: ["status", "expires_at"], where: "deleted_at IS NULL" },
  ])

export default Quote
