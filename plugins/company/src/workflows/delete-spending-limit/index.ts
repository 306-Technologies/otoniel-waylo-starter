import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { checkEmployeeChangeStep } from "../shared-steps/check-employee-change"
import { deleteSpendingLimitStep } from "./steps/delete-spending-limit"

export type DeleteSpendingLimitInput = {
  company_id: string
  employee_id: string
  currency_code: string
  actor_customer_id?: string
}

// Removes an employee's limit in one currency, under the same rules as
// setting it. The employee then has no limit in that currency.
export const deleteSpendingLimitWorkflow = createWorkflow(
  "delete-spending-limit",
  function (input: DeleteSpendingLimitInput) {
    const checkInput = transform({ input }, ({ input }) => ({
      company_id: input.company_id,
      employee_id: input.employee_id,
      actor_customer_id: input.actor_customer_id,
      change: { kind: "spending_limit" as const },
    }))

    checkEmployeeChangeStep(checkInput)

    const deleteInput = transform({ input }, ({ input }) => ({
      employee_id: input.employee_id,
      currency_code: input.currency_code.toLowerCase(),
    }))

    const deleted = deleteSpendingLimitStep(deleteInput)

    const eventData = transform({ input }, ({ input }) => ({
      id: input.employee_id,
      company_id: input.company_id,
    }))

    emitEventStep({ eventName: "employee.updated", data: eventData })

    return new WorkflowResponse(deleted)
  }
)
