import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { startCmsSyncRunStep } from "./steps/start-cms-sync-run"

// Starts a full sync from the admin. The job advances it a page at a time.
export const startCmsSyncRunWorkflow = createWorkflow(
  "start-cms-sync-run",
  function () {
    return new WorkflowResponse(startCmsSyncRunStep())
  },
)
