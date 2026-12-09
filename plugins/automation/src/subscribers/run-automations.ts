import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { forEachLimited } from "../automation/concurrency"
import { AUTOMATION_EVENT_NAMES } from "../automation/events"
import { deliverAutomationDeliveryWorkflow } from "../workflows/deliver-automation-delivery"
import { triggerAutomationsWorkflow } from "../workflows/trigger-automations"

const SEND_CONCURRENCY = 5

const asError = (error: unknown): Error => (error instanceof Error ? error : new Error(String(error)))

// Recording deliveries is DB-only and deduped by event id, so a failure there
// is rethrown for the event bus to retry; nothing else would recover it.
// Sending is best-effort: a failed send is left to the retry job.
export default async function runAutomations({
  event,
  container,
}: SubscriberArgs<Record<string, unknown>>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  let deliveryIds: string[] = []
  try {
    const { result } = await triggerAutomationsWorkflow(container).run({
      input: { event_name: event.name, data: event.data, emitted_at: event.metadata?.created_at },
    })
    deliveryIds = result
  } catch (error) {
    logger.error(`[automation:run] Couldn't record deliveries for ${event.name}`, asError(error))
    throw error
  }

  await forEachLimited(deliveryIds, SEND_CONCURRENCY, async (id) => {
    try {
      await deliverAutomationDeliveryWorkflow(container).run({ input: { delivery_id: id } })
    } catch (error) {
      logger.warn(`[automation:run] Delivery ${id} left for the retry job: ${asError(error).message}`)
    }
  })
}

export const config: SubscriberConfig = {
  event: AUTOMATION_EVENT_NAMES,
}
