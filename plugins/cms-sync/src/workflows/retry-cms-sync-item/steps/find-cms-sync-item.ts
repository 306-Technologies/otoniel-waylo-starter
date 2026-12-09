import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { cmsSyncConfig } from "../../../cms-sync/config"
import type { ItemKey } from "../../../cms-sync/record-items"
import { CMS_SYNC_MODULE } from "../../../modules/cms-sync"
import type CmsSyncModuleService from "../../../modules/cms-sync/service"

// The item's record, for queueing again. Read-only.
export const findCmsSyncItemStep = createStep(
  "find-cms-sync-item",
  async (input: { id: string }, { container }) => {
    if (!cmsSyncConfig()) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "The CMS sync isn't configured",
      )
    }
    const service = container.resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)
    const [item] = await service.listCmsSyncItems({ id: input.id })
    if (!item) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Sync item with id ${input.id} was not found`,
      )
    }
    const items: ItemKey[] = [
      { entity: item.entity, medusa_id: item.medusa_id },
    ]
    return new StepResponse({ items })
  },
)
