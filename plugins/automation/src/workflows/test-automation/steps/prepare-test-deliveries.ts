import { generateEntityId, MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { findAutomationEvent, sampleData, TEST_EVENT } from "../../../automation/events"
import { buildPayload } from "../../../automation/payload"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"
import type { NewDelivery } from "../../shared-steps/create-automation-deliveries"

// A test goes to every action, active or not and whatever the conditions,
// with sample data shaped like the automation's event.
export const prepareTestDeliveriesStep = createStep(
  "prepare-test-deliveries",
  async (input: { automation_id: string }, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const [automation] = await service.listAutomations({ id: input.automation_id }, { relations: ["actions"] })
    if (!automation) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Automation with id ${input.automation_id} was not found`)
    }
    const now = new Date()
    const eventId = generateEntityId(undefined, "evt")
    const payload = buildPayload({
      eventId,
      type: TEST_EVENT,
      data: sampleData(findAutomationEvent(automation.event)),
      now,
    })
    const deliveries = [...automation.actions]
      .sort((a, b) => a.position - b.position)
      .map((action): NewDelivery => ({
        automation_id: automation.id,
        action_id: action.id,
        action_type: action.type,
        event_name: TEST_EVENT,
        event_id: eventId,
        is_test: true,
        payload,
        next_attempt_at: now,
      }))
    return new StepResponse({ deliveries })
  }
)
