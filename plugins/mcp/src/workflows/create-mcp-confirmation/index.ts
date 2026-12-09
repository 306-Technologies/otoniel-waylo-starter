import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  type CreateMcpConfirmationInput,
  createMcpConfirmationStep,
} from "./steps/create-mcp-confirmation"

// A single-use token that lets one exact call run once a person confirmed it.
export const createMcpConfirmationWorkflow = createWorkflow(
  "create-mcp-confirmation",
  function (input: CreateMcpConfirmationInput) {
    createMcpConfirmationStep(input)
    return new WorkflowResponse(undefined)
  }
)
