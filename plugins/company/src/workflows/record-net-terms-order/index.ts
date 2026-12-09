import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createNetTermsOrderStep } from "./steps/create-net-terms-order"
import { resolveNetTermsOrderStep } from "./steps/resolve-net-terms-order"

// Records an order paid by invoice with the due date its company's terms give
// it now, so later changes to the terms don't move it. Checkout records it
// first (hooks/order-created.ts); this is the order.placed backfill, and a
// recorded order is left alone.
export const recordNetTermsOrderWorkflow = createWorkflow(
  "record-net-terms-order",
  function (input: { order_id: string }) {
    const plan = resolveNetTermsOrderStep(input)
    const recorded = createNetTermsOrderStep(plan)

    return new WorkflowResponse(recorded)
  }
)
