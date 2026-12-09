import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { ListMcpAuditEntriesQuery } from "../../../../schemas/mcp-connections"
import { listMcpAuditEntries, type McpAuditEntry } from "../../../projections/mcp-audit-entry"

// Super Admins only (SUPER_ADMIN_ROUTES in the access-control plugin).
export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListMcpAuditEntriesQuery>,
  res: MedusaResponse<{ audit_entries: McpAuditEntry[]; count: number; limit: number; offset: number }>
) {
  const { skip = 0, take } = req.queryConfig.pagination
  const { actor_id, created_after, created_before } = req.validatedQuery
  const { audit_entries, count } = await listMcpAuditEntries(
    req.scope,
    { actor_id, created_after, created_before },
    { skip, take }
  )
  res.status(200).json({ audit_entries, count, limit: take ?? audit_entries.length, offset: skip })
}
