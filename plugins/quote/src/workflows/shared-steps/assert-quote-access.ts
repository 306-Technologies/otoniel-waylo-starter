import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  assertCompanyPermission,
  getCompanyMembership,
  type CompanyPermissionCheck,
} from "@waylo-commerce/company/membership"
import { quoteNotFoundError } from "../../errors"
import { QUOTE_MODULE } from "../../modules/quote"
import type QuoteModuleService from "../../modules/quote/service"
import { assertQuotesEnabled } from "../../quotes/quote-settings"
import { canSeeQuote } from "../../quotes/quote-visibility"

export type AssertQuoteAccessStepInput = CompanyPermissionCheck & {
  quote_id: string
  customer_id: string
}

// The buyer-side gate for every store quote workflow, which the starter
// lacked: quotes switched on, the company permission, then the quote visible
// to this buyer (404 otherwise). Read-only, so no compensation.
export const assertQuoteAccessStep = createStep(
  "assert-quote-access",
  async (input: AssertQuoteAccessStepInput, { container }) => {
    await assertQuotesEnabled(container)

    const membership = assertCompanyPermission(
      await getCompanyMembership(container, input.customer_id),
      input
    )
    const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
    const [quote] = await quotes.listQuotes({ id: input.quote_id }, { take: 1 })

    if (!quote || !canSeeQuote(membership, input.customer_id, quote)) {
      throw quoteNotFoundError(input.quote_id)
    }

    return new StepResponse({ id: quote.id })
  }
)
