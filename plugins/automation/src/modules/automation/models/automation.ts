import { model } from "@medusajs/framework/utils"
import type { AutomationConditions } from "../../../automation/types"
import AutomationAction from "./automation-action"

const Automation = model
  .define("automation", {
    id: model.id({ prefix: "auto" }).primaryKey(),
    name: model.text().searchable(),
    description: model.text().nullable(),
    event: model.text(),
    is_active: model.boolean().default(true),
    consecutive_failures: model.number().default(0),
    paused_at: model.dateTime().nullable(),
    paused_reason: model.text().nullable(),
    conditions: model.json<AutomationConditions>().nullable(),
    actions: model.hasMany(() => AutomationAction, { mappedBy: "automation" }),
  })
  .cascades({ delete: ["actions"] })
  .indexes([{ on: ["event", "is_active"], where: "deleted_at IS NULL" }])

export default Automation
