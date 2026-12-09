import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { createCmsClient } from "../../../cms-sync/client"
import { cmsSyncConfig } from "../../../cms-sync/config"
import { catalogReader } from "../../../cms-sync/query"
import { sendRecord, type SendResult } from "../../../cms-sync/send"
import { CMS_SYNC_MODULE } from "../../../modules/cms-sync"
import type CmsSyncModuleService from "../../../modules/cms-sync/service"

export type SendCmsSyncItemStepOutput =
  | { skipped: true; item_id: string }
  | {
      skipped: false
      item_id: string
      attempts: number
      attempted_at: string
      requested_at: string
      result: SendResult
    }

// Sends once, under the item's lock, re-reading the item first so one already synced by another
// run is skipped. `requested_at` travels with the result: if a newer change arrives during the
// send, the record step leaves the item pending. Nothing to compensate: a write can't be unsent.
export const sendCmsSyncItemStep = createStep(
  "send-cms-sync-item",
  async (input: { item_id: string }, { container }) => {
    const config = cmsSyncConfig()
    const service = container.resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)
    const [item] = await service.listCmsSyncItems({ id: input.item_id })
    if (
      !config ||
      !item ||
      item.status === "synced" ||
      item.status === "failed"
    ) {
      return new StepResponse<SendCmsSyncItemStepOutput>({
        skipped: true,
        item_id: input.item_id,
      })
    }
    // Taken before the Query read (catalog.md, "Writing").
    const readAt = new Date()
    const result = await sendRecord({
      reader: catalogReader(container),
      client: createCmsClient(config),
      entity: item.entity,
      medusaId: item.medusa_id,
      readAt,
      onUnexpected: (error) =>
        container
          .resolve(ContainerRegistrationKeys.LOGGER)
          .error(
            `[cms-sync:send] Unexpected error sending item ${item.id} (${item.entity} ${item.medusa_id})`,
            error,
          ),
    })
    return new StepResponse<SendCmsSyncItemStepOutput>({
      skipped: false,
      item_id: item.id,
      attempts: item.attempts + 1,
      attempted_at: readAt.toISOString(),
      requested_at: new Date(item.requested_at).toISOString(),
      result,
    })
  },
)
