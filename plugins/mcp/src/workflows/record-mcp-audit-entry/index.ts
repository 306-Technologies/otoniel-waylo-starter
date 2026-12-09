import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  type CreateMcpAuditEntryInput,
  createMcpAuditEntryStep,
} from "./steps/create-mcp-audit-entry"

// One entry per tool call: who, through which client, what route and how it
// ended. Never bodies or query values.
export const recordMcpAuditEntryWorkflow = createWorkflow(
  "record-mcp-audit-entry",
  function (input: CreateMcpAuditEntryInput) {
    createMcpAuditEntryStep(input)
    return new WorkflowResponse(undefined)
  }
)
