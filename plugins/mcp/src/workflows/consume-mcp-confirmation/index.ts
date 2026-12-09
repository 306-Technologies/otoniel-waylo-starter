import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  type ConsumeMcpConfirmationInput,
  consumeMcpConfirmationStep,
} from "./steps/consume-mcp-confirmation"

// Whether a confirm token is valid for this person and this exact call.
export const consumeMcpConfirmationWorkflow = createWorkflow(
  "consume-mcp-confirmation",
  function (input: ConsumeMcpConfirmationInput) {
    const valid = consumeMcpConfirmationStep(input)
    return new WorkflowResponse(valid)
  }
)
