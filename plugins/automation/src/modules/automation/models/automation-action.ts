import { model } from "@medusajs/framework/utils"
import type { StoredActionConfig } from "../../../automation/types"
import Automation from "./automation"

// `secret` signs webhook deliveries, so it is stored as is. It is never
// returned by a read route; only create and rotate show it once.
const AutomationAction = model.define("automation_action", {
  id: model.id({ prefix: "autoact" }).primaryKey(),
  type: model.enum(["webhook", "email", "slack"]),
  config: model.json<StoredActionConfig>(),
  secret: model.text().nullable(),
  position: model.number().default(0),
  automation: model.belongsTo(() => Automation, { mappedBy: "actions" }),
})

export default AutomationAction
