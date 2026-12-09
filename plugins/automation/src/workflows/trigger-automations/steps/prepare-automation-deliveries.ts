import { ContainerRegistrationKeys, generateEntityId } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { conditionsMatch } from "../../../automation/conditions"
import { findAutomationEvent, snapshotFields } from "../../../automation/events"
import { buildPayload, eventIdFor, toPlainData } from "../../../automation/payload"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"
import type { NewDelivery } from "../../shared-steps/create-automation-deliveries"

const FIRST_RETRY_MS = 60_000

export type PrepareAutomationDeliveriesStepInput = {
  event_name: string
  data: Record<string, unknown>
  emitted_at?: unknown
}

// One delivery per action of every active automation on this event whose
// conditions match the record as it is now, skipping actions that already
// have a delivery for this event (a redelivered event). Reads only.
export const prepareAutomationDeliveriesStep = createStep(
  "prepare-automation-deliveries",
  async (input: PrepareAutomationDeliveriesStepInput, { container }) => {
    const definition = findAutomationEvent(input.event_name)
    const recordId = input.data.id
    if (!definition || typeof recordId !== "string") {
      return new StepResponse<{ deliveries: NewDelivery[] }>({ deliveries: [] })
    }

    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const automations = await service.listAutomations(
      { event: input.event_name, is_active: true },
      { relations: ["actions"] }
    )
    if (!automations.length) {
      return new StepResponse<{ deliveries: NewDelivery[] }>({ deliveries: [] })
    }

    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: records } = await query.graph({
      entity: definition.entity,
      fields: snapshotFields(definition),
      filters: { id: recordId },
    })
    const [record] = records
    if (!record) {
      return new StepResponse<{ deliveries: NewDelivery[] }>({ deliveries: [] })
    }

    const now = new Date()
    const data = toPlainData(record)
    const eventId = eventIdFor(
      { name: input.event_name, recordId, emittedAt: input.emitted_at },
      () => generateEntityId(undefined, "evt")
    )
    const alreadyRecorded = new Set(
      (await service.listAutomationDeliveries({ event_id: eventId }, { select: ["action_id"] })).map(
        (row) => row.action_id
      )
    )
    const payload = buildPayload({ eventId, type: input.event_name, data, now })
    const deliveries = automations
      .filter((automation) => conditionsMatch(data, automation.conditions))
      .flatMap((automation) =>
        [...automation.actions]
          .sort((a, b) => a.position - b.position)
          .filter((action) => !alreadyRecorded.has(action.id))
          .map((action): NewDelivery => ({
            automation_id: automation.id,
            action_id: action.id,
            action_type: action.type,
            event_name: input.event_name,
            event_id: eventId,
            is_test: false,
            payload,
            next_attempt_at: new Date(now.getTime() + FIRST_RETRY_MS),
          }))
      )
    return new StepResponse({ deliveries })
  }
)
