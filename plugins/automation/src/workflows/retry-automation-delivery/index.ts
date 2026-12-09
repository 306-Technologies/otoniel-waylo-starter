import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  resetAutomationDeliveryStep,
  type ResetAutomationDeliveryStepInput,
} from "./steps/reset-automation-delivery"

// Queues a delivery for another attempt now, under the delivery's lock so a
// send in progress can't be reset. The caller sends it with
// deliver-automation-delivery, which takes the lock again.
export const retryAutomationDeliveryWorkflow = createWorkflow(
  "retry-automation-delivery",
  function (input: ResetAutomationDeliveryStepInput) {
    const key = transform({ input }, ({ input }) => `automation-delivery:${input.delivery_id}`)
    acquireLockStep({ key, timeout: 15, ttl: 60 })
    const reset = resetAutomationDeliveryStep(input)
    releaseLockStep({ key })

    return new WorkflowResponse(reset)
  }
)
