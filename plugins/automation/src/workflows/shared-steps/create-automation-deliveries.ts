import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { AutomationActionType, AutomationWebhookPayload } from "../../automation/types"
import { AUTOMATION_MODULE } from "../../modules/automation"
import type AutomationModuleService from "../../modules/automation/service"

export type NewDelivery = {
  automation_id: string
  action_id: string
  action_type: AutomationActionType
  event_name: string
  event_id: string
  is_test: boolean
  payload: AutomationWebhookPayload
  next_attempt_at: Date
}

export const createAutomationDeliveriesStep = createStep(
  "create-automation-deliveries",
  async (input: { deliveries: NewDelivery[] }, { container }) => {
    if (!input.deliveries.length) {
      return new StepResponse<string[], string[]>([], [])
    }
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const created = await service.createAutomationDeliveries(
      input.deliveries.map((delivery) => ({ ...delivery, status: "pending" as const, attempts: 0 }))
    )
    const ids = created.map((row) => row.id)
    return new StepResponse(ids, ids)
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }
    await container.resolve<AutomationModuleService>(AUTOMATION_MODULE).deleteAutomationDeliveries(ids)
  }
)
