import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { updateQuotesStep } from "../shared-steps/update-quotes"
import { validateQuoteTransitionStep } from "../shared-steps/validate-quote-transition"

// From the B2B Starter: the merchant rejects an open quote. Final.
export const merchantRejectQuoteWorkflow = createWorkflow(
  "merchant-reject-quote",
  function (input: { quote_id: string }) {
    const quote = validateQuoteTransitionStep({
      quote_id: input.quote_id,
      to: "merchant_rejected",
    })
    const updated = updateQuotesStep(
      transform({ quote }, ({ quote }) => ({
        id: quote.id,
        status: "merchant_rejected" as const,
      }))
    )

    emitEventStep({
      eventName: "quote.rejected",
      data: transform({ quote }, ({ quote }) => ({
        id: quote.id,
        status: "merchant_rejected",
      })),
    }).config({ name: "emit-quote-rejected" })

    return new WorkflowResponse(updated)
  }
)
