import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { type CreateMcpClientInput, createMcpClientStep } from "./steps/create-mcp-client"

// Dynamic client registration (RFC 7591): any MCP client may register, and a
// person still has to sign in and consent before it gets a token.
export const registerMcpClientWorkflow = createWorkflow(
  "register-mcp-client",
  function (input: CreateMcpClientInput) {
    const client = createMcpClientStep(input)
    return new WorkflowResponse(client)
  }
)
