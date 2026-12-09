import type { MedusaContainer } from "@medusajs/framework/types"
import { forEachLimited } from "./concurrency"
import { AUTOMATION_MODULE } from "../modules/automation"
import type AutomationModuleService from "../modules/automation/service"
import { deliverAutomationDeliveryWorkflow } from "../workflows/deliver-automation-delivery"

export const BATCH_SIZE = 50
const CONCURRENCY = 5
// Below the job's one-minute schedule, so runs don't pile up behind a slow
// endpoint. What isn't started waits for the next run.
const TIME_BUDGET_MS = 45_000

export type RetryRunSummary = { selected: number; done: number; failed: number }

// Due deliveries, oldest first, a few at a time. Each attempt runs under the
// delivery's lock, so overlapping runs or the subscriber can't send one twice.
export async function retryDueDeliveries(
  container: MedusaContainer,
  now: Date = new Date()
): Promise<RetryRunSummary> {
  const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
  const due = await service.listAutomationDeliveries(
    { status: ["pending", "retrying"], next_attempt_at: { $lte: now } },
    { select: ["id"], take: BATCH_SIZE, order: { next_attempt_at: "ASC" } }
  )

  let done = 0
  let failed = 0
  await forEachLimited(
    due,
    CONCURRENCY,
    async (delivery) => {
      try {
        await deliverAutomationDeliveryWorkflow(container).run({ input: { delivery_id: delivery.id } })
        done += 1
      } catch {
        failed += 1
      }
    },
    { deadline: Date.now() + TIME_BUDGET_MS }
  )
  return { selected: due.length, done, failed }
}
