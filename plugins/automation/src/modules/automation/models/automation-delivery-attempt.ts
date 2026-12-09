import { model } from "@medusajs/framework/utils"

const AutomationDeliveryAttempt = model
  .define("automation_delivery_attempt", {
    id: model.id({ prefix: "autoatt" }).primaryKey(),
    delivery_id: model.text(),
    attempt: model.number(),
    ok: model.boolean(),
    response_status: model.number().nullable(),
    error: model.text().nullable(),
    attempted_at: model.dateTime(),
  })
  .indexes([{ on: ["delivery_id"], where: "deleted_at IS NULL" }])

export default AutomationDeliveryAttempt
