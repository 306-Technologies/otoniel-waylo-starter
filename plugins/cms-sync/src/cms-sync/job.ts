import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { CMS_SYNC_MODULE } from "../modules/cms-sync"
import type CmsSyncModuleService from "../modules/cms-sync/service"
import { advanceCmsSyncRunWorkflow } from "../workflows/advance-cms-sync-run"
import { sendCmsSyncItemWorkflow } from "../workflows/send-cms-sync-item"
import { forEachLimited } from "./concurrency"
import { cmsSyncConfig } from "./config"

export const SEND_BATCH_SIZE = 500
const SEND_CONCURRENCY = 5
// Below the job's one-minute schedule, so runs don't pile up behind a slow CMS. A full sync gets
// the first part; what isn't done waits for the next run.
const RUN_BUDGET_MS = 15_000
const TIME_BUDGET_MS = 45_000

export type CmsSyncJobSummary = {
  pages: number
  selected: number
  done: number
  failed: number
}

const asError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error))

/**
 * Every minute: advance the oldest running full sync a few pages, then send due items, oldest
 * first, a few at a time. Each send runs under its item's lock, so overlapping runs, the
 * subscriber and an admin retry can't write one record twice at once.
 */
export async function runCmsSyncJob(
  container: MedusaContainer,
  now: number = Date.now(),
): Promise<CmsSyncJobSummary> {
  const summary: CmsSyncJobSummary = {
    pages: 0,
    selected: 0,
    done: 0,
    failed: 0,
  }
  if (!cmsSyncConfig()) return summary
  const service = container.resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  const [run] = await service.listCmsSyncRuns(
    { status: "running" },
    { take: 1, select: ["id"], order: { started_at: "ASC" } },
  )
  if (run) {
    while (Date.now() < now + RUN_BUDGET_MS) {
      try {
        const { result } = await advanceCmsSyncRunWorkflow(container).run({
          input: { run_id: run.id },
        })
        summary.pages += 1
        if (!result.more) break
      } catch (error) {
        // Usually another instance holding the run's lock.
        logger.warn(
          `[cms-sync:job] Full sync ${run.id} not advanced: ${asError(error).message}`,
        )
        break
      }
    }
  }

  const due = await service.listCmsSyncItems(
    { status: ["pending", "retrying"], next_attempt_at: { $lte: new Date() } },
    {
      select: ["id"],
      take: SEND_BATCH_SIZE,
      order: { next_attempt_at: "ASC" },
    },
  )
  summary.selected = due.length
  await forEachLimited(
    due,
    SEND_CONCURRENCY,
    async (item) => {
      try {
        await sendCmsSyncItemWorkflow(container).run({
          input: { item_id: item.id },
        })
        summary.done += 1
      } catch {
        summary.failed += 1
      }
    },
    { deadline: now + TIME_BUDGET_MS },
  )
  return summary
}
