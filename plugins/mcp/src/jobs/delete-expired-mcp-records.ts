import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { deleteExpiredMcpRecordsWorkflow } from "../workflows/delete-expired-mcp-records"

const AUDIT_RETENTION_DAYS = 90
const DAY_MS = 24 * 60 * 60 * 1000

// Audit entries are kept 90 days (ADR 0023); spent codes and tokens a day.
export default async function deleteExpiredMcpRecordsJob(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const now = Date.now()
  try {
    const { result } = await deleteExpiredMcpRecordsWorkflow(container).run({
      input: {
        audit_before: new Date(now - AUDIT_RETENTION_DAYS * DAY_MS),
        expired_before: new Date(now - DAY_MS),
      },
    })
    logger.info(
      `[mcp:cleanup-job] Deleted ${result.audit_entries} audit entries and ${result.expired} expired credentials`
    )
  } catch (error) {
    const cause = error instanceof Error ? error : new Error(String(error))
    logger.error("[mcp:cleanup-job] Couldn't delete expired MCP records", cause)
  }
}

export const config = {
  name: "delete-expired-mcp-records",
  schedule: "43 3 * * *",
}
