import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { assertQuoteAccessStep } from "../shared-steps/assert-quote-access"
import { updateQuotesStep } from "../shared-steps/update-quotes"
import { validateQuoteTransitionStep } from "../shared-steps/validate-quote-transition"

export type RequestQuoteChangesInput = {
  quote_id: string
  customer_id: string
}

// The buyer sends a sent or rejected quote back to the merchant. Not in the
// starter. Clears expires_at so the job can't expire it while the merchant
// works on it; sending again sets a new one.
export const requestQuoteChangesWorkflow = createWorkflow(
  "request-quote-changes",
  function (input: RequestQuoteChangesInput) {
    assertQuoteAccessStep({
      quote_id: input.quote_id,
      customer_id: input.customer_id,
      permission: "shop",
      requireActiveCompany: true,
    })
    const quote = validateQuoteTransitionStep({
      quote_id: input.quote_id,
      to: "pending_merchant",
    })
    const updated = updateQuotesStep(
      transform({ quote }, ({ quote }) => ({
        id: quote.id,
        status: "pending_merchant" as const,
        expires_at: null,
      }))
    )

    emitEventStep({
      eventName: "quote.changes-requested",
      data: transform({ quote }, ({ quote }) => ({ id: quote.id })),
    }).config({ name: "emit-quote-changes-requested" })

    return new WorkflowResponse(updated)
  }
)
