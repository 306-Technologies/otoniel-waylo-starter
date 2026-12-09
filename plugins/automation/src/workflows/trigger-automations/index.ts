import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createAutomationDeliveriesStep } from "../shared-steps/create-automation-deliveries"
import {
  prepareAutomationDeliveriesStep,
  type PrepareAutomationDeliveriesStepInput,
} from "./steps/prepare-automation-deliveries"

// Records the deliveries an event causes. Sending is separate
// (deliver-automation-delivery), so a slow endpoint never holds up the event
// and every delivery can be retried on its own.
export const triggerAutomationsWorkflow = createWorkflow(
  "trigger-automations",
  function (input: PrepareAutomationDeliveriesStepInput) {
    const prepared = prepareAutomationDeliveriesStep(input)
    return new WorkflowResponse(createAutomationDeliveriesStep(prepared))
  }
)
