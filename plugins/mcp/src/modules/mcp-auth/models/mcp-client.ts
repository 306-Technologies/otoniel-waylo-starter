import { model } from "@medusajs/framework/utils"

// A client that registered itself (RFC 7591). Only public clients with PKCE, so no secret.
const McpClient = model.define("mcp_client", {
  id: model.id({ prefix: "mcpcli" }).primaryKey(),
  client_name: model.text(),
  redirect_uris: model.array(),
})

export default McpClient
