import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { forEachLimited } from "../cms-sync/concurrency"
import { cmsSyncConfig } from "../cms-sync/config"
import { SYNC_EVENT_NAMES } from "../cms-sync/entities"
import { catalogReader } from "../cms-sync/query"
import { resolveEvent } from "../cms-sync/resolve-event"
import { recordCmsSyncItemsWorkflow } from "../workflows/record-cms-sync-items"
import { sendCmsSyncItemWorkflow } from "../workflows/send-cms-sync-item"

const SEND_CONCURRENCY = 5
// One shared option can re-sync hundreds of products. The subscriber sends what it can in this
// time and leaves the rest to the job, so it doesn't hold the event worker.
const SEND_BUDGET_MS = 10_000

const asError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error))

// Queues the changed records (DB only), rethrowing a failure for the event bus to retry, since
// nothing else would recover it. Then sends them at once, best-effort: a failed send is left to
// the job. With CMS_SYNC_URL unset nothing is recorded.
export default async function syncCatalogToCms({
  event,
  container,
}: SubscriberArgs<{ id?: unknown }>) {
  if (!cmsSyncConfig()) return
  const id = event.data?.id
  if (typeof id !== "string" || !id) return
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  let itemIds: string[] = []
  try {
    const items = await resolveEvent(catalogReader(container), event.name, id)
    if (!items.length) return
    const { result } = await recordCmsSyncItemsWorkflow(container).run({
      input: { items },
    })
    itemIds = result.item_ids
  } catch (error) {
    logger.error(
      `[cms-sync:subscriber] Couldn't queue ${event.name} ${id}`,
      asError(error),
    )
    throw error
  }

  await forEachLimited(
    itemIds,
    SEND_CONCURRENCY,
    async (itemId) => {
      try {
        await sendCmsSyncItemWorkflow(container).run({
          input: { item_id: itemId },
        })
      } catch (error) {
        logger.warn(
          `[cms-sync:subscriber] Item ${itemId} left for the job: ${asError(error).message}`,
        )
      }
    },
    { deadline: Date.now() + SEND_BUDGET_MS },
  )
}

export const config: SubscriberConfig = {
  event: SYNC_EVENT_NAMES,
}
