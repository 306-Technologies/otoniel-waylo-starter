import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  getQuoteValidityDays,
  quoteExpiry,
} from "../../../quotes/quote-settings"

// `quote.validity_days` from now, with the company's override. Read-only.
export const computeQuoteExpiryStep = createStep(
  "compute-quote-expiry",
  async (input: { company_id: string }, { container }) => {
    const days = await getQuoteValidityDays(container, input.company_id)
    return new StepResponse(quoteExpiry(new Date(), days))
  }
)
