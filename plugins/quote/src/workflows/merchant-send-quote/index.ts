import {
  emitEventStep,
  requestOrderEditRequestWorkflow,
  useQueryGraphStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { updateQuotesStep } from "../shared-steps/update-quotes"
import { validateQuoteTransitionStep } from "../shared-steps/validate-quote-transition"
import { computeQuoteExpiryStep } from "./steps/compute-quote-expiry"

export type MerchantSendQuoteInput = {
  quote_id: string
  user_id: string
}

// From the B2B Starter: sends the merchant's edited quote to the buyer. Adds
// the status check, the expiry date, and the quote.sent event. The admin
// screen requests the order edit before sending; API callers may not, so
// it's requested here when still pending.
export const merchantSendQuoteWorkflow = createWorkflow(
  "merchant-send-quote",
  function (input: MerchantSendQuoteInput) {
    const quote = validateQuoteTransitionStep({
      quote_id: input.quote_id,
      to: "pending_customer",
    })

    const { data: orderChanges } = useQueryGraphStep({
      entity: "order_change",
      fields: ["id", "status"],
      filters: { id: quote.order_change_id },
    }).config({ name: "quote-order-change-query" })

    when("request-quote-order-edit", { orderChanges }, ({ orderChanges }) =>
      orderChanges[0]?.status === "pending"
    ).then(() => {
      const requestInput = transform({ quote, input }, ({ quote, input }) => ({
        order_id: quote.draft_order_id,
        requested_by: input.user_id,
      }))
      requestOrderEditRequestWorkflow.runAsStep({ input: requestInput })
    })

    const expiresAt = computeQuoteExpiryStep({ company_id: quote.company_id })
    const update = transform({ quote, expiresAt }, ({ quote, expiresAt }) => ({
      id: quote.id,
      status: "pending_customer" as const,
      expires_at: expiresAt,
    }))
    const updated = updateQuotesStep(update)

    emitEventStep({
      eventName: "quote.sent",
      data: transform({ quote }, ({ quote }) => ({ id: quote.id })),
    }).config({ name: "emit-quote-sent" })

    return new WorkflowResponse(updated)
  }
)
