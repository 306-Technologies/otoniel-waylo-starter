import { model } from "@medusajs/framework/utils"

const McpConfirmation = model
  .define("mcp_confirmation", {
    id: model.id({ prefix: "mcpconf" }).primaryKey(),
    token_hash: model.text(),
    actor_type: model.text(),
    actor_id: model.text(),
    call_hash: model.text(),
    expires_at: model.dateTime(),
    used_at: model.dateTime().nullable(),
  })
  .indexes([{ on: ["token_hash"], unique: true, where: "deleted_at IS NULL" }])

export default McpConfirmation
