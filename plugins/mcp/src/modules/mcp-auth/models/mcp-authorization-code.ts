import { model } from "@medusajs/framework/utils"

const McpAuthorizationCode = model
  .define("mcp_authorization_code", {
    id: model.id({ prefix: "mcpcode" }).primaryKey(),
    code_hash: model.text(),
    grant_id: model.text(),
    code_challenge: model.text(),
    redirect_uri: model.text(),
    expires_at: model.dateTime(),
    used_at: model.dateTime().nullable(),
  })
  .indexes([{ on: ["code_hash"], unique: true, where: "deleted_at IS NULL" }])

export default McpAuthorizationCode
