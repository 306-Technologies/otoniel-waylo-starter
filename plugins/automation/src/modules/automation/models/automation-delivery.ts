import { model } from "@medusajs/framework/utils"
import type { AutomationWebhookPayload } from "../../../automation/types"

// Ids, not relations, so the history outlives a deleted automation or action.
const AutomationDelivery = model
  .define("automation_delivery", {
    id: model.id({ prefix: "autodel" }).primaryKey(),
    automation_id: model.text(),
    action_id: model.text(),
    action_type: model.enum(["webhook", "email", "slack"]),
    event_name: model.text(),
    event_id: model.text(),
    status: model.enum(["pending", "retrying", "delivered", "failed"]).default("pending"),
    attempts: model.number().default(0),
    is_test: model.boolean().default(false),
    payload: model.json<AutomationWebhookPayload>(),
    next_attempt_at: model.dateTime().nullable(),
    last_attempt_at: model.dateTime().nullable(),
    response_status: model.number().nullable(),
    last_error: model.text().nullable(),
  })
  .indexes([
    { on: ["status", "next_attempt_at"], where: "deleted_at IS NULL" },
    { on: ["automation_id"], where: "deleted_at IS NULL" },
    { on: ["event_id"], where: "deleted_at IS NULL" },
    { on: ["action_id", "event_id"], unique: true, where: "deleted_at IS NULL" },
  ])

export default AutomationDelivery
