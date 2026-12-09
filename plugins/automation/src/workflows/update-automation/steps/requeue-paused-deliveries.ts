import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { PAUSED_DELIVERY_ERROR } from "../../../automation/pausing"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"

export type RequeuePausedDeliveriesStepInput = { automation_id: string; paused_at: string }

// Deliveries held back by an automatic pause are due again now. Ones that
// failed at the endpoint before the pause keep waiting for a manual retry.
export const requeuePausedDeliveriesStep = createStep(
  "requeue-paused-deliveries",
  async (input: RequeuePausedDeliveriesStepInput, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const held = await service.listAutomationDeliveries(
      {
        automation_id: input.automation_id,
        status: "failed",
        is_test: false,
        last_error: PAUSED_DELIVERY_ERROR,
        last_attempt_at: { $gte: new Date(input.paused_at) },
      },
      { select: ["id", "next_attempt_at"] }
    )
    if (!held.length) {
      return new StepResponse({ requeued: 0 }, [])
    }
    const now = new Date()
    await service.updateAutomationDeliveries(
      held.map((delivery) => ({ id: delivery.id, status: "retrying" as const, next_attempt_at: now }))
    )
    return new StepResponse(
      { requeued: held.length },
      held.map((delivery) => ({ id: delivery.id, next_attempt_at: delivery.next_attempt_at }))
    )
  },
  async (held, { container }) => {
    if (!held?.length) {
      return
    }
    await container
      .resolve<AutomationModuleService>(AUTOMATION_MODULE)
      .updateAutomationDeliveries(held.map((delivery) => ({ ...delivery, status: "failed" as const })))
  }
)
