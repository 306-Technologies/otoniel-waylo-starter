import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { SpendingPeriod } from "@waylo-commerce/types"
import { checkEmployeeChangeStep } from "../shared-steps/check-employee-change"
import { upsertSpendingLimitStep } from "./steps/upsert-spending-limit"

export type SetSpendingLimitInput = {
  company_id: string
  employee_id: string
  amount: number
  currency_code: string
  period?: SpendingPeriod | null
  actor_customer_id?: string
}

// Sets an employee's limit in one currency, replacing the limit already set
// in that currency. Buyers can't set their own, and only owners set an owner's.
export const setSpendingLimitWorkflow = createWorkflow(
  "set-spending-limit",
  function (input: SetSpendingLimitInput) {
    const checkInput = transform({ input }, ({ input }) => ({
      company_id: input.company_id,
      employee_id: input.employee_id,
      actor_customer_id: input.actor_customer_id,
      change: { kind: "spending_limit" as const },
    }))

    checkEmployeeChangeStep(checkInput)

    const upsertInput = transform({ input }, ({ input }) => ({
      employee_id: input.employee_id,
      amount: input.amount,
      currency_code: input.currency_code.toLowerCase(),
      period: input.period ?? null,
    }))

    const limit = upsertSpendingLimitStep(upsertInput)

    const eventData = transform({ input }, ({ input }) => ({
      id: input.employee_id,
      company_id: input.company_id,
    }))

    emitEventStep({ eventName: "employee.updated", data: eventData })

    return new WorkflowResponse(limit)
  }
)
