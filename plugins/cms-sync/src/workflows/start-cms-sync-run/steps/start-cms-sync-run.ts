import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { cmsSyncConfig } from "../../../cms-sync/config"
import { SYNC_ENTITIES } from "../../../cms-sync/entities"
import { isUniqueViolation } from "../../../cms-sync/errors"
import { CMS_SYNC_MODULE } from "../../../modules/cms-sync"
import type CmsSyncModuleService from "../../../modules/cms-sync/service"

// One full sync at a time. The check gives a clear error; a partial unique index on running runs
// stops two admins starting one at the same moment.
export const startCmsSyncRunStep = createStep(
  "start-cms-sync-run",
  async (_input: undefined, { container }) => {
    if (!cmsSyncConfig()) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "The CMS sync isn't configured",
      )
    }
    const service = container.resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)
    const [running] = await service.listCmsSyncRuns(
      { status: "running" },
      { take: 1, select: ["id"] },
    )
    if (running) {
      throw new MedusaError(
        MedusaError.Types.CONFLICT,
        "A full sync is already running",
      )
    }
    const conflict = new MedusaError(
      MedusaError.Types.CONFLICT,
      "A full sync is already running",
    )
    const run = await service
      .createCmsSyncRuns({
        status: "running",
        entity: SYNC_ENTITIES[0].name,
        phase: "records",
        cursor: 0,
        queued: 0,
        started_at: new Date(),
      })
      .catch((error: unknown) => {
        throw isUniqueViolation(error) ? conflict : error
      })
    return new StepResponse({ id: run.id }, run.id)
  },
  async (id, { container }) => {
    if (!id) return
    await container
      .resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)
      .deleteCmsSyncRuns(id)
  },
)
