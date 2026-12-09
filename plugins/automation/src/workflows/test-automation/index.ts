import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createAutomationDeliveriesStep } from "../shared-steps/create-automation-deliveries"
import { prepareTestDeliveriesStep } from "./steps/prepare-test-deliveries"

// Records a test delivery for each action. The caller sends them with
// deliver-automation-delivery, like any other delivery.
export const testAutomationWorkflow = createWorkflow(
  "test-automation",
  function (input: { automation_id: string }) {
    return new WorkflowResponse(createAutomationDeliveriesStep(prepareTestDeliveriesStep(input)))
  }
)
