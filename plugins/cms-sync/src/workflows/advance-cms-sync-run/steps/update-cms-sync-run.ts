import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { CMS_SYNC_MODULE } from "../../../modules/cms-sync"
import type CmsSyncModuleService from "../../../modules/cms-sync/service"
import type { CollectCmsSyncRunPageStepOutput } from "./collect-cms-sync-run-page"

type Previous = {
  id: string
  status: "running" | "completed" | "failed"
  entity: "product" | "category" | "collection"
  phase: "records" | "sweep"
  cursor: number
  queued: number
  finished_at: string | null
  last_error: string | null
}

// Moves the run's cursor past the page and counts the items it queued. Compensation puts the
// run back, so a failed workflow re-reads the same page next time.
export const updateCmsSyncRunStep = createStep(
  "update-cms-sync-run",
  async (
    input: { page: CollectCmsSyncRunPageStepOutput; queued: number },
    { container },
  ) => {
    if (!input.page.active) return new StepResponse(undefined)
    const service = container.resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)
    const [run] = await service.listCmsSyncRuns({ id: input.page.run_id })
    if (!run) return new StepResponse(undefined)
    const { next } = input.page
    await service.updateCmsSyncRuns({
      id: run.id,
      status: next.status,
      entity: next.entity,
      phase: next.phase,
      cursor: next.cursor,
      queued: run.queued + input.queued,
      finished_at: next.finished_at ? new Date(next.finished_at) : null,
      last_error: next.last_error,
    })
    return new StepResponse<undefined, Previous>(undefined, {
      id: run.id,
      status: run.status,
      entity: run.entity,
      phase: run.phase,
      cursor: run.cursor,
      queued: run.queued,
      finished_at: run.finished_at
        ? new Date(run.finished_at).toISOString()
        : null,
      last_error: run.last_error,
    })
  },
  async (previous, { container }) => {
    if (!previous) return
    await container
      .resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)
      .updateCmsSyncRuns({
        ...previous,
        finished_at: previous.finished_at
          ? new Date(previous.finished_at)
          : null,
      })
  },
)
