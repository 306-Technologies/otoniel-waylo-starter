import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { nextAttemptAt } from "../../../automation/backoff"
import { PAUSED_DELIVERY_ERROR, type DeliveryOutcome } from "../../../automation/pausing"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"
import type { SendAutomationDeliveryStepOutput } from "./send-automation-delivery"

export type RecordAutomationAttemptStepOutput = {
  automation_id: string
  outcome: DeliveryOutcome
  counts_toward_pause: boolean
  error: string | null
} | null

// No compensation, deliberately: the request was already sent and can't be
// undone, so rolling the delivery back to pending would only send it again.
export const recordAutomationAttemptStep = createStep(
  "record-automation-attempt",
  async (input: SendAutomationDeliveryStepOutput, { container }) => {
    if (input.skipped) {
      return new StepResponse<RecordAutomationAttemptStepOutput>(null)
    }
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const attemptedAt = new Date(input.attempted_at)
    const error = input.result.ok ? null : input.result.error
    // A resume between the send and now has already re-queued held
    // deliveries, so this one is queued again here instead.
    const resumedMeanwhile =
      error === PAUSED_DELIVERY_ERROR &&
      (await service.listAutomations({ id: input.automation_id }, { select: ["id", "is_active"] }))[0]?.is_active ===
        true
    const retryAt = resumedMeanwhile
      ? attemptedAt
      : input.result.ok || !input.result.retryable
        ? null
        : nextAttemptAt(input.attempts, attemptedAt)
    const status = input.result.ok ? "delivered" : retryAt ? "retrying" : "failed"

    await service.updateAutomationDeliveries({
      id: input.delivery_id,
      status,
      attempts: input.attempts,
      last_attempt_at: attemptedAt,
      next_attempt_at: retryAt,
      response_status: input.result.response_status,
      last_error: error,
    })
    await service.createAutomationDeliveryAttempts({
      delivery_id: input.delivery_id,
      attempt: input.attempts,
      ok: input.result.ok,
      response_status: input.result.response_status,
      error,
      attempted_at: attemptedAt,
    })
    return new StepResponse<RecordAutomationAttemptStepOutput>({
      automation_id: input.automation_id,
      outcome: status,
      counts_toward_pause: input.was_attempted && !input.is_test,
      error,
    })
  }
)
