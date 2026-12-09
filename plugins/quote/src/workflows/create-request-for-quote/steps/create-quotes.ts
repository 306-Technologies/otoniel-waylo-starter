import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { QUOTE_MODULE } from "../../../modules/quote"
import type QuoteModuleService from "../../../modules/quote/service"

export type CreateQuoteInput = {
  company_id: string
  customer_id: string
  cart_id: string
  draft_order_id: string
  order_change_id: string
}

export const createQuotesStep = createStep(
  "create-quotes",
  async (input: CreateQuoteInput, { container }) => {
    const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
    const quote = await quotes.createQuotes(input)

    return new StepResponse(quote, quote.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
    await quotes.deleteQuotes(id)
  }
)
