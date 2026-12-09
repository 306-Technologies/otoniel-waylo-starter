import { model } from "@medusajs/framework/utils"

const WebhookEvent = model
  .define("waylo_pay_webhook_event", {
    id: model.id({ prefix: "wpwhe" }).primaryKey(),
    provider: model.text(),
    notification_id: model.text(),
    event_type: model.text(),
    transaction_id: model.text().nullable(),
  })
  .indexes([{ on: ["notification_id"], unique: true }])

export default WebhookEvent
