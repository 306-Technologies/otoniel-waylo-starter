import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { QuoteStatus } from "@waylo-commerce/types"
import { QUOTE_MODULE } from "../../modules/quote"
import type QuoteModuleService from "../../modules/quote/service"

export type UpdateQuoteInput = {
  id: string
  status: QuoteStatus
  expires_at?: Date | null
  accepted_at?: Date | null
}

export const updateQuotesStep = createStep(
  "update-quotes",
  async (input: UpdateQuoteInput, { container }) => {
    const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
    const previous = await quotes.retrieveQuote(input.id)
    const quote = await quotes.updateQuotes(input)

    return new StepResponse(quote, {
      id: previous.id,
      status: previous.status,
      expires_at: previous.expires_at,
      accepted_at: previous.accepted_at,
    })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }

    const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
    await quotes.updateQuotes(previous)
  }
)
