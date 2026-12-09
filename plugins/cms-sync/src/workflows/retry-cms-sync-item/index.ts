import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { recordCmsSyncItemsStep } from "../shared-steps/record-cms-sync-items"
import { findCmsSyncItemStep } from "./steps/find-cms-sync-item"

// Queues an item again from the admin, with no attempts, as if its record had just changed. The
// caller sends it with send-cms-sync-item, which reads the record's latest data.
export const retryCmsSyncItemWorkflow = createWorkflow(
  "retry-cms-sync-item",
  function (input: { id: string }) {
    const found = findCmsSyncItemStep(input)
    return new WorkflowResponse(recordCmsSyncItemsStep(found))
  },
)
