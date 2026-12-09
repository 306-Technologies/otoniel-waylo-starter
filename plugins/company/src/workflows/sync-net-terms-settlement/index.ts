import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { updateNetTermsSettlementStep } from "./steps/update-net-terms-settlement"

// Keeps `settled_at` on net-terms orders in step with what's still owed, so
// balances only read orders that can still owe money. Run when a payment is
// captured or refunded, when an order's total can change, and by a daily job.
export const syncNetTermsSettlementWorkflow = createWorkflow(
  "sync-net-terms-settlement",
  function (input: { order_ids: string[] }) {
    const changed = updateNetTermsSettlementStep(input)

    return new WorkflowResponse(changed)
  }
)
