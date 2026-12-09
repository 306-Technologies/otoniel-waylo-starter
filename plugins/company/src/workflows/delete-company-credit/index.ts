import {
  acquireLockStep,
  emitEventStep,
  releaseLockStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  NET_TERMS_LOCK_EXPIRE_SECONDS,
  NET_TERMS_LOCK_TIMEOUT_SECONDS,
  netTermsLockKey,
} from "../../credit/lock"
import { assertNoOpenInvoicesStep } from "../shared-steps/assert-no-open-invoices"
import { deleteCompanyCreditStep } from "./steps/delete-company-credit"

export type DeleteCompanyCreditInput = {
  company_id: string
}

// Removes a company's net terms. Refused while the company owes money on
// invoices, so the debt can't drop out of view or out of a new limit.
export const deleteCompanyCreditWorkflow = createWorkflow(
  "delete-company-credit",
  function (input: DeleteCompanyCreditInput) {
    const lockKey = transform({ input }, ({ input }) =>
      netTermsLockKey(input.company_id)
    )
    acquireLockStep({
      key: lockKey,
      timeout: NET_TERMS_LOCK_TIMEOUT_SECONDS,
      ttl: NET_TERMS_LOCK_EXPIRE_SECONDS,
    })
    assertNoOpenInvoicesStep({ company_id: input.company_id })
    const deleted = deleteCompanyCreditStep(input)
    releaseLockStep({ key: lockKey })

    const companyEvent = transform({ input }, ({ input }) => ({
      id: input.company_id,
    }))
    const creditEvent = transform({ deleted, input }, ({ deleted, input }) => ({
      id: deleted.id,
      company_id: input.company_id,
    }))

    emitEventStep({ eventName: "company.updated", data: companyEvent }).config({
      name: "emit-company-updated",
    })
    emitEventStep({
      eventName: "company-credit.updated",
      data: creditEvent,
    }).config({ name: "emit-company-credit-updated" })

    return new WorkflowResponse(deleted)
  }
)
