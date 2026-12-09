import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  rotateAutomationSecretStep,
  type RotateAutomationSecretStepInput,
} from "./steps/rotate-automation-secret"

// Gives a webhook action a new signing secret. The old one stops working for
// the next delivery, retries included.
export const rotateAutomationSecretWorkflow = createWorkflow(
  "rotate-automation-secret",
  function (input: RotateAutomationSecretStepInput) {
    return new WorkflowResponse(rotateAutomationSecretStep(input))
  }
)
