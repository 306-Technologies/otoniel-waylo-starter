import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { deleteDeadMcpGrantsStep } from "./steps/delete-dead-mcp-grants"
import { deleteExpiredMcpCredentialsStep } from "./steps/delete-expired-mcp-credentials"
import { deleteOldMcpAuditEntriesStep } from "./steps/delete-old-mcp-audit-entries"

export type DeleteExpiredMcpRecordsInput = {
  audit_before: Date
  expired_before: Date
}

// Keeps the audit to 90 days and drops spent credentials, dead connections
// and clients nobody connected with.
export const deleteExpiredMcpRecordsWorkflow = createWorkflow(
  "delete-expired-mcp-records",
  function (input: DeleteExpiredMcpRecordsInput) {
    const auditEntries = deleteOldMcpAuditEntriesStep(input.audit_before)
    const credentials = deleteExpiredMcpCredentialsStep(input.expired_before)
    const connections = deleteDeadMcpGrantsStep(input.expired_before)
    const deleted = transform({ auditEntries, credentials, connections }, (counts) => ({
      audit_entries: counts.auditEntries,
      expired: counts.credentials + counts.connections,
    }))
    return new WorkflowResponse(deleted)
  }
)
