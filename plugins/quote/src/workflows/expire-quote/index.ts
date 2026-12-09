import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { updateQuotesStep } from "../shared-steps/update-quotes"
import { validateQuoteTransitionStep } from "../shared-steps/validate-quote-transition"

// Marks one open quote past expires_at as expired. Run by jobs/expire-quotes.
export const expireQuoteWorkflow = createWorkflow(
  "expire-quote",
  function (input: { quote_id: string }) {
    const quote = validateQuoteTransitionStep({
      quote_id: input.quote_id,
      to: "expired",
    })
    const updated = updateQuotesStep(
      transform({ quote }, ({ quote }) => ({
        id: quote.id,
        status: "expired" as const,
      }))
    )

    emitEventStep({
      eventName: "quote.expired",
      data: transform({ quote }, ({ quote }) => ({ id: quote.id })),
    }).config({ name: "emit-quote-expired" })

    return new WorkflowResponse(updated)
  }
)
