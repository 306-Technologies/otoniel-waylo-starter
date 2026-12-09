import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { type RevokeMcpGrantsInput, revokeMcpGrantsStep } from "../shared-steps/revoke-mcp-grants"

// Ends MCP connections: their access and refresh tokens stop working at once.
export const revokeMcpGrantsWorkflow = createWorkflow(
  "revoke-mcp-grants",
  function (input: RevokeMcpGrantsInput) {
    revokeMcpGrantsStep(input)
    return new WorkflowResponse(input.ids)
  }
)
