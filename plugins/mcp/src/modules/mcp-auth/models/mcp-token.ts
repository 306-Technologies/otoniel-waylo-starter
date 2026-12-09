import { model } from "@medusajs/framework/utils"

const McpToken = model
  .define("mcp_token", {
    id: model.id({ prefix: "mcptok" }).primaryKey(),
    token_hash: model.text(),
    grant_id: model.text(),
    type: model.enum(["access", "refresh"]),
    expires_at: model.dateTime(),
    used_at: model.dateTime().nullable(),
  })
  .indexes([
    { on: ["token_hash"], unique: true, where: "deleted_at IS NULL" },
    { on: ["grant_id"], where: "deleted_at IS NULL" },
  ])

export default McpToken
