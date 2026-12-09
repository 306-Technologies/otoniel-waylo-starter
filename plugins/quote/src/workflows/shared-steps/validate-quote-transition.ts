import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { QuoteStatus } from "@waylo-commerce/types"
import { quoteNotFoundError } from "../../errors"
import { QUOTE_MODULE } from "../../modules/quote"
import type QuoteModuleService from "../../modules/quote/service"
import { assertQuoteTransition } from "../../quotes/status-transitions"

export type ValidateQuoteTransitionStepInput = {
  quote_id: string
  to: QuoteStatus
}

// The one place the transition table is enforced. Replaces the starter's
// separate acceptance and rejection checks. Read-only.
export const validateQuoteTransitionStep = createStep(
  "validate-quote-transition",
  async (input: ValidateQuoteTransitionStepInput, { container }) => {
    const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
    const [quote] = await quotes.listQuotes({ id: input.quote_id }, { take: 1 })

    if (!quote) {
      throw quoteNotFoundError(input.quote_id)
    }

    assertQuoteTransition(quote, input.to, new Date())

    return new StepResponse({
      id: quote.id,
      company_id: quote.company_id,
      draft_order_id: quote.draft_order_id,
      order_change_id: quote.order_change_id,
    })
  }
)
