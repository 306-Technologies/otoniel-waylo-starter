import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { ItemKey } from "../../cms-sync/record-items"
import { recordCmsSyncItemsStep } from "../shared-steps/record-cms-sync-items"

// Queues catalog records to send to the CMS, for the subscriber. DB only, so the subscriber can
// rethrow a failure here for the event bus to retry.
export const recordCmsSyncItemsWorkflow = createWorkflow(
  "record-cms-sync-items",
  function (input: { items: ItemKey[] }) {
    return new WorkflowResponse(recordCmsSyncItemsStep(input))
  },
)
