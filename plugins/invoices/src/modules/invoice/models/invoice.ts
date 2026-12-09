import { model } from "@medusajs/framework/utils"

export const INVOICE_STATUSES = ["latest", "stale"] as const

const Invoice = model
  .define("invoice", {
    id: model.id({ prefix: "inv" }).primaryKey(),
    order_id: model.text(),
    display_number: model.number(),
    number: model.text(),
    status: model.enum([...INVOICE_STATUSES]).default("latest"),
    file_id: model.text(),
    issued_at: model.dateTime(),
    generated_at: model.dateTime(),
  })
  .indexes([
    { on: ["order_id"], unique: true },
    { on: ["display_number"], unique: true },
  ])

export default Invoice
