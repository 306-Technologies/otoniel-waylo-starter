import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MCP_SCOPE } from "../../../mcp/auth/oauth"
import type { RegisterMcpClient } from "../../../schemas/mcp-oauth"
import { registerMcpClientWorkflow } from "../../../workflows"

export async function POST(req: MedusaRequest<RegisterMcpClient>, res: MedusaResponse) {
  const { result } = await registerMcpClientWorkflow(req.scope).run({
    input: {
      client_name: req.validatedBody.client_name ?? "MCP client",
      redirect_uris: req.validatedBody.redirect_uris,
    },
  })

  res.setHeader("Cache-Control", "no-store")
  res.status(201).json({
    client_id: result.id,
    client_name: result.client_name,
    redirect_uris: result.redirect_uris,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
    scope: MCP_SCOPE,
    client_id_issued_at: Math.floor(Date.now() / 1000),
  })
}
