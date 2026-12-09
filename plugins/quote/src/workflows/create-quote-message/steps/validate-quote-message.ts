import type { IOrderModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { quoteNotFoundError, quoteRuleError } from "../../../errors"
import { QUOTE_MODULE } from "../../../modules/quote"
import type QuoteModuleService from "../../../modules/quote/service"
import { assertQuoteAcceptsMessages } from "../../../quotes/status-transitions"

export type ValidateQuoteMessageStepInput = {
  quote_id: string
  item_id?: string | null
}

// Messages only on open quotes, and item_id must be a line on the quote,
// counting lines the merchant's edit adds. Read-only.
export const validateQuoteMessageStep = createStep(
  "validate-quote-message",
  async (input: ValidateQuoteMessageStepInput, { container }) => {
    const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
    const [quote] = await quotes.listQuotes({ id: input.quote_id }, { take: 1 })

    if (!quote) {
      throw quoteNotFoundError(input.quote_id)
    }

    assertQuoteAcceptsMessages(quote, new Date())

    if (input.item_id) {
      const orders = container.resolve<IOrderModuleService>(Modules.ORDER)
      const preview = await orders.previewOrderChange(quote.draft_order_id)
      const itemIds = (preview.items ?? []).map((item) => item.id)

      if (!itemIds.includes(input.item_id)) {
        throw quoteRuleError("item_not_in_quote")
      }
    }

    return new StepResponse({ id: quote.id })
  }
)
