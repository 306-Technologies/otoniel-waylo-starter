import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { QUOTE_MODULE } from "../../modules/quote"
import type QuoteModuleService from "../../modules/quote/service"

export type CreateQuoteMessageInput = {
  quote_id: string
  text: string
  item_id?: string | null
  admin_id?: string
  customer_id?: string
}

export const createQuoteMessageStep = createStep(
  "create-quote-message",
  async (input: CreateQuoteMessageInput, { container }) => {
    const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
    const message = await quotes.createQuoteMessages({
      quote_id: input.quote_id,
      text: input.text,
      item_id: input.item_id ?? null,
      admin_id: input.admin_id ?? null,
      customer_id: input.customer_id ?? null,
    })

    return new StepResponse(message, message.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
    await quotes.deleteQuoteMessages(id)
  }
)
