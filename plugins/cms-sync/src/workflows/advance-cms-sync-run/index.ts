import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { recordCmsSyncItemsStep } from "../shared-steps/record-cms-sync-items"
import { collectCmsSyncRunPageStep } from "./steps/collect-cms-sync-run-page"
import { updateCmsSyncRunStep } from "./steps/update-cms-sync-run"

const RUN_LOCK = "cms-sync-run"

// Advances a full sync by one page: reads the page, queues its records, moves the cursor. The
// lock stops two job runs (on two instances) from reading the same page. Items are sent by the
// job like any other change, under their own locks.
export const advanceCmsSyncRunWorkflow = createWorkflow(
  "advance-cms-sync-run",
  function (input: { run_id: string }) {
    acquireLockStep({ key: RUN_LOCK, timeout: 1, ttl: 120 })
    const page = collectCmsSyncRunPageStep(input)
    const items = transform({ page }, ({ page }) => ({
      items: page.active ? page.items : [],
    }))
    const recorded = recordCmsSyncItemsStep(items)
    const update = transform({ page, recorded }, ({ page, recorded }) => ({
      page,
      queued: recorded.item_ids.length,
    }))
    updateCmsSyncRunStep(update)
    releaseLockStep({ key: RUN_LOCK })

    return new WorkflowResponse(
      transform({ page }, ({ page }) => ({
        // Stop for this job run when the run is over or the page hit an error, so a failing
        // CMS isn't asked again straight away.
        more:
          page.active &&
          page.next.status === "running" &&
          page.next.last_error === null,
      })),
    )
  },
)
