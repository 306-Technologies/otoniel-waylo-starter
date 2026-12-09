import { model } from "@medusajs/framework/utils"

const McpGrant = model
  .define("mcp_grant", {
    id: model.id({ prefix: "mcpgrt" }).primaryKey(),
    client_id: model.text(),
    actor_type: model.enum(["user", "customer"]),
    actor_id: model.text(),
    auth_identity_id: model.text(),
    endpoint: model.enum(["admin", "store"]),
    revoked_at: model.dateTime().nullable(),
  })
  .indexes([{ on: ["actor_type", "actor_id"], where: "deleted_at IS NULL" }])

export default McpGrant
