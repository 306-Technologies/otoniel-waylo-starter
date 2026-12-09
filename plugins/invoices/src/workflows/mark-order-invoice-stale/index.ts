import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { markInvoiceStaleStep } from "./steps/mark-invoice-stale"

// Flags an order's invoice once the order changed, so staff see the PDF is out of date
// until it is generated again.
export const markOrderInvoiceStaleWorkflow = createWorkflow(
  "mark-order-invoice-stale",
  function (input: { order_id: string }) {
    return new WorkflowResponse(markInvoiceStaleStep(input))
  }
)
