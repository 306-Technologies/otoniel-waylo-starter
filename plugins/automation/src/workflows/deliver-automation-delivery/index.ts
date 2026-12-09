import { acquireLockStep, releaseLockStep, sendNotificationsStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { pausedNotice } from "../../automation/pausing"
import { recordAutomationAttemptStep } from "./steps/record-automation-attempt"
import { sendAutomationDeliveryStep } from "./steps/send-automation-delivery"
import { trackAutomationHealthStep } from "./steps/track-automation-health"

// Makes one attempt at a delivery and records the result: delivered, retrying
// at the next backoff time, or failed. The lock stops the subscriber, the
// retry job and a manual retry from sending the same delivery at once. Final
// results count toward pausing an automation whose endpoint keeps failing.
export const deliverAutomationDeliveryWorkflow = createWorkflow(
  "deliver-automation-delivery",
  function (input: { delivery_id: string }) {
    const key = transform({ input }, ({ input }) => `automation-delivery:${input.delivery_id}`)
    acquireLockStep({ key, timeout: 15, ttl: 60 })
    const sent = sendAutomationDeliveryStep(input)
    const recorded = recordAutomationAttemptStep(sent)

    const health = when(
      "changes-automation-health",
      { recorded },
      ({ recorded }) => !!recorded?.counts_toward_pause && recorded.outcome !== "retrying"
    ).then(() => {
      const automationKey = transform({ recorded }, ({ recorded }) => `automation:${recorded?.automation_id}`)
      acquireLockStep({ key: automationKey, timeout: 15, ttl: 60 }).config({ name: "acquire-automation-lock" })
      const tracked = trackAutomationHealthStep(
        transform({ recorded }, ({ recorded }) => ({
          automation_id: recorded?.automation_id ?? "",
          outcome: recorded?.outcome ?? "retrying",
          error: recorded?.error ?? null,
        }))
      )
      releaseLockStep({ key: automationKey }).config({ name: "release-automation-lock" })
      return tracked
    })

    when("automation-paused", { health }, ({ health }) => !!health?.paused).then(() => {
      sendNotificationsStep(
        transform({ health }, ({ health }) => [
          {
            to: "",
            channel: "feed",
            template: "admin-ui",
            data: {
              title: "Automation paused",
              description: pausedNotice(health?.paused?.name ?? "", health?.paused?.failures ?? 0),
            },
          },
        ])
      ).config({ continueOnPermanentFailure: true })
    })

    releaseLockStep({ key })

    return new WorkflowResponse(transform({ input }, ({ input }) => ({ id: input.delivery_id })))
  }
)
