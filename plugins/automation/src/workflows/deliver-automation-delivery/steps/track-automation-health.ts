import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { healthAfter, pausedReason, type DeliveryOutcome } from "../../../automation/pausing"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"

export type TrackAutomationHealthStepInput = { automation_id: string; outcome: DeliveryOutcome; error: string | null }

export type TrackAutomationHealthStepOutput = {
  paused: { id: string; name: string; reason: string; failures: number } | null
}

type Snapshot = {
  id: string
  consecutive_failures: number
  is_active: boolean
  paused_at: Date | string | null
  paused_reason: string | null
}

type Previous = { before: Snapshot; written: { consecutive_failures: number; paused_at: string | null } }

const sameTime = (a: Date | string | null, b: Date | string | null): boolean =>
  (a ? new Date(a).getTime() : null) === (b ? new Date(b).getTime() : null)

// Counts an automation's failed deliveries in a row and pauses it at the
// threshold. Runs under the automation's lock, so parallel deliveries count once each.
export const trackAutomationHealthStep = createStep(
  "track-automation-health",
  async (input: TrackAutomationHealthStepInput, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const [automation] = await service.listAutomations({ id: input.automation_id })
    const change = automation?.is_active ? healthAfter(automation.consecutive_failures, input.outcome) : null
    if (!automation || !change) {
      return new StepResponse<TrackAutomationHealthStepOutput, Previous | null>({ paused: null }, null)
    }

    const reason = pausedReason(change.consecutive_failures, input.error)
    const pausedAt = change.pause ? new Date() : null
    const writtenPausedAt = pausedAt ?? automation.paused_at
    await service.updateAutomations({
      id: automation.id,
      consecutive_failures: change.consecutive_failures,
      ...(pausedAt ? { is_active: false, paused_at: pausedAt, paused_reason: reason } : {}),
    })
    return new StepResponse<TrackAutomationHealthStepOutput, Previous | null>(
      {
        paused: change.pause
          ? { id: automation.id, name: automation.name, reason, failures: change.consecutive_failures }
          : null,
      },
      {
        before: {
          id: automation.id,
          consecutive_failures: automation.consecutive_failures,
          is_active: automation.is_active,
          paused_at: automation.paused_at,
          paused_reason: automation.paused_reason,
        },
        written: {
          consecutive_failures: change.consecutive_failures,
          paused_at: writtenPausedAt ? new Date(writtenPausedAt).toISOString() : null,
        },
      }
    )
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const [current] = await service.listAutomations(
      { id: previous.before.id },
      { select: ["id", "consecutive_failures", "paused_at"] }
    )
    // A later delivery or a resume has moved the row on; restoring would undo it.
    if (
      !current ||
      current.consecutive_failures !== previous.written.consecutive_failures ||
      !sameTime(current.paused_at, previous.written.paused_at)
    ) {
      return
    }
    await service.updateAutomations({
      ...previous.before,
      paused_at: previous.before.paused_at ? new Date(previous.before.paused_at) : null,
    })
  }
)
