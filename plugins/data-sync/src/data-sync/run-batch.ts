import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type { SourceEntityType, SyncError, SyncItemResult, SyncOutcome, SyncSummary } from "./types"

export function toSyncError(error: unknown): SyncError {
  if (MedusaError.isMedusaError(error)) {
    return { code: error.type, message: error.message }
  }
  return { code: MedusaError.Types.UNEXPECTED_STATE, message: "The item could not be saved" }
}

export const logItemFailure =
  (container: MedusaContainer, entity: string, sourceSystem: string) =>
  (item: { source_id: string }, error: unknown) => {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    const message = `[data-sync:${entity}] Item failed source_system=${sourceSystem} source_id=${item.source_id}`
    if (MedusaError.isMedusaError(error) && error.type !== MedusaError.Types.UNEXPECTED_STATE) {
      logger.warn(`${message}: ${error.message}`)
      return
    }
    logger.error(message, error instanceof Error ? error : undefined)
  }

// Two syncs of one source record at once would both see it as new; the lock makes the second wait and update.
export const withSourceLock = <T>(
  container: MedusaContainer,
  entityType: SourceEntityType,
  sourceSystem: string,
  sourceId: string,
  job: () => Promise<T>,
): Promise<T> =>
  container.resolve(Modules.LOCKING).execute(`data-sync:${entityType}:${sourceSystem}:${sourceId}`, job, { timeout: 60 })

export function summarize(results: { status: SyncItemResult["status"] }[]): SyncSummary {
  const summary: SyncSummary = { created: 0, updated: 0, unchanged: 0, failed: 0 }
  for (const { status } of results) {
    summary[status] += 1
  }
  return summary
}

// Items run one at a time, each in its own workflow, so a failure undoes only that item.
export async function runSyncBatch<Item extends { source_id: string }, Extra extends object>(
  items: Item[],
  run: (item: Item) => Promise<SyncOutcome<Extra>>,
  onError: (item: Item, error: unknown) => void = () => {},
): Promise<{ results: SyncItemResult<Extra>[]; summary: SyncSummary }> {
  const results: SyncItemResult<Extra>[] = []
  for (const item of items) {
    try {
      const outcome = await run(item)
      results.push({ ...outcome, source_id: item.source_id, error: null })
    } catch (error) {
      onError(item, error)
      results.push({ source_id: item.source_id, status: "failed", id: null, error: toSyncError(error) })
    }
  }
  return { results, summary: summarize(results) }
}
