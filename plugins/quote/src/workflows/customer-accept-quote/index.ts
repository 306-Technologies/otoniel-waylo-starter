import {
  confirmDraftOrderEditWorkflow,
  convertDraftOrderWorkflow,
  emitEventStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { assertQuoteAccessStep } from "../shared-steps/assert-quote-access"
import { updateQuotesStep } from "../shared-steps/update-quotes"
import { validateQuoteTransitionStep } from "../shared-steps/validate-quote-transition"

export type CustomerAcceptQuoteInput = {
  quote_id: string
  customer_id: string
}

// From the B2B Starter: the buyer accepts, the merchant's order edit is
// confirmed, and the draft order becomes an order. ADR 0006 replaces the
// starter's direct is_draft_order update with convertDraftOrderWorkflow, so
// the order gets tax refreshed, stock reserved, and order.placed. The edit is
// confirmed with the draft order variant, which reserves nothing:
// confirmOrderEditRequestWorkflow would reserve edited lines and conversion
// would reserve them again. The quote is marked accepted last.
export const customerAcceptQuoteWorkflow = createWorkflow(
  "customer-accept-quote",
  function (input: CustomerAcceptQuoteInput) {
    assertQuoteAccessStep({
      quote_id: input.quote_id,
      customer_id: input.customer_id,
      permission: "shop",
      requireActiveCompany: true,
    })
    const quote = validateQuoteTransitionStep({
      quote_id: input.quote_id,
      to: "accepted",
    })

    confirmDraftOrderEditWorkflow.runAsStep({
      input: transform({ quote, input }, ({ quote, input }) => ({
        order_id: quote.draft_order_id,
        confirmed_by: input.customer_id,
      })),
    })

    convertDraftOrderWorkflow.runAsStep({
      input: transform({ quote }, ({ quote }) => ({ id: quote.draft_order_id })),
    })

    const updated = updateQuotesStep(
      transform({ quote }, ({ quote }) => ({
        id: quote.id,
        status: "accepted" as const,
        accepted_at: new Date(),
      }))
    )

    emitEventStep({
      eventName: "quote.accepted",
      data: transform({ quote }, ({ quote }) => ({
        id: quote.id,
        order_id: quote.draft_order_id,
      })),
    }).config({ name: "emit-quote-accepted" })

    return new WorkflowResponse(updated)
  }
)
