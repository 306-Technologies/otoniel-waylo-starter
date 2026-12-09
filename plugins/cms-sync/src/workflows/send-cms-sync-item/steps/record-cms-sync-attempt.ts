import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { attemptOutcome } from "../../../cms-sync/attempt"
import { recordItems } from "../../../cms-sync/record-items"
import { CMS_SYNC_MODULE } from "../../../modules/cms-sync"
import type CmsSyncModuleService from "../../../modules/cms-sync/service"
import type { SendCmsSyncItemStepOutput } from "./send-cms-sync-item"

// Records the attempt. No compensation, deliberately (an exception noted in the plugin's
// AGENTS.md): the write already reached the CMS, so rolling the item back would only send it
// again. Links the CMS didn't have are queued first, leaving ones already queued alone.
//
// The item is only updated while its `requested_at` is the one the send read, in one statement.
// If the record changed during the send, the item stays pending for the newer change and only
// the attempt time is kept.
export const recordCmsSyncAttemptStep = createStep(
  "record-cms-sync-attempt",
  async (input: SendCmsSyncItemStepOutput, { container }) => {
    if (input.skipped) return new StepResponse(undefined)
    const service = container.resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)
    const attemptedAt = new Date(input.attempted_at)
    const { result } = input

    if (!result.ok && result.missing.length) {
      await recordItems(service, result.missing, { keepQueued: true })
    }

    const outcome = attemptOutcome(result, input.attempts, attemptedAt)
    const applied = await service.updateItemIfUnchanged(
      input.item_id,
      new Date(input.requested_at),
      outcome,
    )
    if (!applied) {
      await service.updateCmsSyncItems({
        id: input.item_id,
        last_attempt_at: attemptedAt,
      })
      return new StepResponse(undefined)
    }
    if (outcome.status === "failed") {
      container
        .resolve(ContainerRegistrationKeys.LOGGER)
        .warn(
          `[cms-sync:send] Item ${input.item_id} failed after ${input.attempts} attempt(s)`,
        )
    }
    return new StepResponse(undefined)
  },
)
