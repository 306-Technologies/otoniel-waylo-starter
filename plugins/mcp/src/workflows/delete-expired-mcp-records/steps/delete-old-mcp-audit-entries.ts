import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { mcpAuthService } from "../../shared-steps/service"

const BATCH = 500

// Deleting can't be undone, so there is no compensation.
export const deleteOldMcpAuditEntriesStep = createStep(
  "delete-old-mcp-audit-entries",
  async (before: Date, { container }) => {
    const service = mcpAuthService(container)
    let deleted = 0
    for (;;) {
      const entries = await service.listMcpAuditEntries(
        { created_at: { $lt: before } },
        { select: ["id"], take: BATCH }
      )
      if (!entries.length) {
        return new StepResponse(deleted)
      }
      await service.deleteMcpAuditEntries(entries.map((entry) => entry.id))
      deleted += entries.length
    }
  }
)
