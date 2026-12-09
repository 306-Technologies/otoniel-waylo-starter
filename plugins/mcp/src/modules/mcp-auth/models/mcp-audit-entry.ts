import { model } from "@medusajs/framework/utils"

// Never holds bodies or query values (ADR 0023).
const McpAuditEntry = model
  .define("mcp_audit_entry", {
    id: model.id({ prefix: "mcpaud" }).primaryKey(),
    actor_type: model.enum(["user", "customer", "api-key"]),
    actor_id: model.text(),
    client_id: model.text().nullable(),
    endpoint: model.enum(["admin", "store"]),
    tool: model.text(),
    method: model.text().nullable(),
    path: model.text().nullable(),
    status: model.number().nullable(),
    refusal_code: model.text().nullable(),
  })
  .indexes([
    { on: ["created_at"], where: "deleted_at IS NULL" },
    { on: ["actor_id", "created_at"], where: "deleted_at IS NULL" },
  ])

export default McpAuditEntry
