import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { methodNotAllowed, serveMcp } from "../../mcp/serve"

// The secret-key alias of /mcp/admin, kept for one minor release (ADR 0023).
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Deprecation", "true")
  res.setHeader("Link", '</mcp/admin>; rel="successor-version"')
  await serveMcp(req, res)
}

export const GET = methodNotAllowed
export const DELETE = methodNotAllowed
