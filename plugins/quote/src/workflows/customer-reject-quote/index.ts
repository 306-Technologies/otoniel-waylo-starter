import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { assertQuoteAccessStep } from "../shared-steps/assert-quote-access"
import { updateQuotesStep } from "../shared-steps/update-quotes"
import { validateQuoteTransitionStep } from "../shared-steps/validate-quote-transition"

export type CustomerRejectQuoteInput = {
  quote_id: string
  customer_id: string
}

// From the B2B Starter: the buyer rejects a sent quote. Adds the ownership and
// status checks the starter lacked. The order edit stays open so the buyer
// can still ask for changes.
export const customerRejectQuoteWorkflow = createWorkflow(
  "customer-reject-quote",
  function (input: CustomerRejectQuoteInput) {
    assertQuoteAccessStep({
      quote_id: input.quote_id,
      customer_id: input.customer_id,
      permission: "shop",
      requireActiveCompany: true,
    })
    const quote = validateQuoteTransitionStep({
      quote_id: input.quote_id,
      to: "customer_rejected",
    })
    const updated = updateQuotesStep(
      transform({ quote }, ({ quote }) => ({
        id: quote.id,
        status: "customer_rejected" as const,
      }))
    )

    emitEventStep({
      eventName: "quote.rejected",
      data: transform({ quote }, ({ quote }) => ({
        id: quote.id,
        status: "customer_rejected",
      })),
    }).config({ name: "emit-quote-rejected" })

    return new WorkflowResponse(updated)
  }
)
