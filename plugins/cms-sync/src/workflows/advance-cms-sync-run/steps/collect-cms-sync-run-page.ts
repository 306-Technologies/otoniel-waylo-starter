import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { createCmsClient } from "../../../cms-sync/client"
import { cmsSyncConfig } from "../../../cms-sync/config"
import { collectRunPage, type RunPage } from "../../../cms-sync/full-sync"
import { catalogReader } from "../../../cms-sync/query"
import { CMS_SYNC_MODULE } from "../../../modules/cms-sync"
import type CmsSyncModuleService from "../../../modules/cms-sync/service"

export type CollectCmsSyncRunPageStepOutput =
  | { active: false; run_id: string }
  | ({ active: true; run_id: string } & RunPage)

// Reads the next page of a full sync from Medusa or the CMS. Read-only, so nothing to compensate.
export const collectCmsSyncRunPageStep = createStep(
  "collect-cms-sync-run-page",
  async (input: { run_id: string }, { container }) => {
    const config = cmsSyncConfig()
    const service = container.resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)
    const [run] = await service.listCmsSyncRuns({ id: input.run_id })
    if (!config || !run || run.status !== "running") {
      return new StepResponse<CollectCmsSyncRunPageStepOutput>({
        active: false,
        run_id: input.run_id,
      })
    }
    const page = await collectRunPage(
      catalogReader(container),
      createCmsClient(config),
      {
        status: run.status,
        entity: run.entity,
        phase: run.phase,
        cursor: run.cursor,
        started_at: new Date(run.started_at).toISOString(),
        finished_at: null,
        last_error: run.last_error,
      },
      new Date(),
      (error) =>
        container
          .resolve(ContainerRegistrationKeys.LOGGER)
          .error(
            `[cms-sync:full-sync] Unexpected error in full sync ${run.id}`,
            error,
          ),
    )
    return new StepResponse<CollectCmsSyncRunPageStepOutput>({
      active: true,
      run_id: run.id,
      ...page,
    })
  },
)
