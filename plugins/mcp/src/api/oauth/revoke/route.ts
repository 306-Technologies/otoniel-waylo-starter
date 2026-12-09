import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { hashSecret } from "../../../mcp/auth/secrets"
import { MCP_AUTH_MODULE } from "../../../modules/mcp-auth"
import type McpAuthModuleService from "../../../modules/mcp-auth/service"
import type { RevokeMcpToken } from "../../../schemas/mcp-oauth"
import { revokeMcpGrantsWorkflow } from "../../../workflows"

// RFC 7009. Revoking either token ends the whole connection. Always 200, so
// the answer says nothing about whether the token existed.
export async function POST(req: MedusaRequest<RevokeMcpToken>, res: MedusaResponse) {
  const service = req.scope.resolve<McpAuthModuleService>(MCP_AUTH_MODULE)
  const [token] = await service.listMcpTokens(
    { token_hash: hashSecret(req.validatedBody.token) },
    { select: ["grant_id"] }
  )
  if (token) {
    const [grant] = await service.listMcpGrants(
      { id: token.grant_id, client_id: req.validatedBody.client_id },
      { select: ["id"] }
    )
    if (grant) {
      await revokeMcpGrantsWorkflow(req.scope).run({ input: { ids: [grant.id] } })
    }
  }

  res.setHeader("Cache-Control", "no-store")
  res.status(200).json({})
}
