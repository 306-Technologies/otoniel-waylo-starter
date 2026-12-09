import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { recordCmsSyncAttemptStep } from "./steps/record-cms-sync-attempt"
import { sendCmsSyncItemStep } from "./steps/send-cms-sync-item"

// Makes one attempt at sending a record to the CMS and records the result. The CMS's stale check
// has no row lock, so the lock keeps one write per record in flight across the subscriber, the
// job (live changes and full syncs) and a retry from the admin. There is one item per record, so
// the item's lock is the record's.
export const sendCmsSyncItemWorkflow = createWorkflow(
  "send-cms-sync-item",
  function (input: { item_id: string }) {
    const key = transform(
      { input },
      ({ input }) => `cms-sync-item:${input.item_id}`,
    )
    acquireLockStep({ key, timeout: 15, ttl: 120 })
    const sent = sendCmsSyncItemStep(input)
    recordCmsSyncAttemptStep(sent)
    releaseLockStep({ key })

    return new WorkflowResponse(
      transform({ input }, ({ input }) => ({ id: input.item_id })),
    )
  },
)
