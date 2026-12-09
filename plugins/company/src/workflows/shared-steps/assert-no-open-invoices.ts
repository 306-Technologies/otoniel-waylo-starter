import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { hasOpenInvoices } from "../../credit/has-open-invoices"
import { netTermsOpenInvoicesError } from "../../errors"

// Removing net terms or changing their currency while money is owed would
// drop those orders from the limit. Read-only, so no compensation.
export const assertNoOpenInvoicesStep = createStep(
  "assert-no-open-invoices",
  async (input: { company_id: string }, { container }) => {
    if (await hasOpenInvoices(container, input.company_id)) {
      throw netTermsOpenInvoicesError()
    }
    return new StepResponse(undefined)
  }
)
