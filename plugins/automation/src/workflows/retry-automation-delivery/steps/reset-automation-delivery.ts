import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"

export type ResetAutomationDeliveryStepInput = { automation_id: string; delivery_id: string }

// Makes a failed or retrying delivery due now. It keeps its attempts, so a
// manual retry of a used-up delivery is one more attempt, not a new schedule.
export const resetAutomationDeliveryStep = createStep(
  "reset-automation-delivery",
  async (input: ResetAutomationDeliveryStepInput, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const [delivery] = await service.listAutomationDeliveries({
      id: input.delivery_id,
      automation_id: input.automation_id,
    })
    if (!delivery) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Delivery with id ${input.delivery_id} was not found`)
    }
    if (delivery.status === "delivered") {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This delivery was already delivered.")
    }
    await service.updateAutomationDeliveries({ id: delivery.id, status: "retrying", next_attempt_at: new Date() })
    return new StepResponse({ id: delivery.id }, {
      id: delivery.id,
      status: delivery.status,
      next_attempt_at: delivery.next_attempt_at,
    })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    await container.resolve<AutomationModuleService>(AUTOMATION_MODULE).updateAutomationDeliveries(previous)
  }
)
