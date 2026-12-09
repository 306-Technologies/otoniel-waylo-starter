import {
  acquireLockStep,
  emitEventStep,
  releaseLockStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { CompanyCreditStatus } from "@waylo-commerce/types"
import { resolveCompanyCurrencyStep } from "../shared-steps/resolve-company-currency"
import {
  NET_TERMS_LOCK_EXPIRE_SECONDS,
  NET_TERMS_LOCK_TIMEOUT_SECONDS,
  netTermsLockKey,
} from "../../credit/lock"
import { assertNoOpenInvoicesStep } from "../shared-steps/assert-no-open-invoices"
import { loadCreditCompanyStep } from "./steps/load-credit-company"
import { upsertCompanyCreditStep } from "./steps/upsert-company-credit"

export type SetCompanyCreditInput = {
  company_id: string
  status: CompanyCreditStatus
  terms_days: number
  credit_limit?: number | null
  currency_code?: string
}

// Gives a company net terms and a credit limit, or changes them. Reads and
// writes under the credit lock, so checkout can't slip an order in between;
// changing the currency is refused while money is owed.
export const setCompanyCreditWorkflow = createWorkflow(
  "set-company-credit",
  function (input: SetCompanyCreditInput) {
    const lockKey = transform({ input }, ({ input }) =>
      netTermsLockKey(input.company_id)
    )
    acquireLockStep({
      key: lockKey,
      timeout: NET_TERMS_LOCK_TIMEOUT_SECONDS,
      ttl: NET_TERMS_LOCK_EXPIRE_SECONDS,
    })

    const company = loadCreditCompanyStep({ company_id: input.company_id })

    const upsertInput = transform({ input, company }, ({ input, company }) => ({
      company_id: input.company_id,
      status: input.status,
      terms_days: input.terms_days,
      credit_limit:
        input.credit_limit === undefined
          ? (company.credit?.credit_limit ?? null)
          : input.credit_limit,
      currency_code: (
        input.currency_code ??
        company.credit?.currency_code ??
        company.currency_code
      ).toLowerCase(),
      credit_limit_sent: input.credit_limit !== undefined,
    }))

    when(
      "check-credit-currency",
      { input },
      ({ input }) => input.currency_code !== undefined
    ).then(() => {
      resolveCompanyCurrencyStep(upsertInput)
    })

    when(
      "credit-currency-changes",
      { upsertInput, company },
      ({ upsertInput, company }) =>
        Boolean(company.credit?.currency_code) &&
        company.credit?.currency_code !== upsertInput.currency_code
    ).then(() => {
      assertNoOpenInvoicesStep({ company_id: input.company_id })
    })

    const credit = upsertCompanyCreditStep(upsertInput)

    releaseLockStep({ key: lockKey })

    const companyEvent = transform({ input }, ({ input }) => ({
      id: input.company_id,
    }))
    const creditEvent = transform({ credit, input }, ({ credit, input }) => ({
      id: credit.id,
      company_id: input.company_id,
    }))

    emitEventStep({ eventName: "company.updated", data: companyEvent }).config({
      name: "emit-company-updated",
    })
    emitEventStep({
      eventName: "company-credit.updated",
      data: creditEvent,
    }).config({ name: "emit-company-credit-updated" })

    return new WorkflowResponse(credit)
  }
)
