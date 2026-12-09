import {
  acquireLockStep,
  emitEventStep,
  linkCustomersToCustomerGroupStep,
  releaseLockStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { checkEmployeeChangeStep } from "../shared-steps/check-employee-change"
import {
  EMPLOYEE_LOCK_TIMEOUT_SECONDS,
  EMPLOYEE_LOCK_TTL_SECONDS,
  employeeLockKey,
} from "../shared-steps/employee-lock"
import { updateEmployeeStep } from "../shared-steps/update-employee"

export type RemoveEmployeeInput = {
  company_id: string
  employee_id: string
  actor_customer_id?: string
}

// Removes an employee under the owner rules: the row stays as `removed` for
// order history, and the customer leaves the company's customer group so its
// prices stop applying. The customer account stays.
export const removeEmployeeWorkflow = createWorkflow(
  "remove-employee",
  function (input: RemoveEmployeeInput) {
    const lockKey = transform({ input }, ({ input }) =>
      employeeLockKey(input.company_id)
    )

    acquireLockStep({
      key: lockKey,
      timeout: EMPLOYEE_LOCK_TIMEOUT_SECONDS,
      ttl: EMPLOYEE_LOCK_TTL_SECONDS,
    })

    const checkInput = transform({ input }, ({ input }) => ({
      company_id: input.company_id,
      employee_id: input.employee_id,
      actor_customer_id: input.actor_customer_id,
      change: { kind: "remove" as const },
    }))
    const target = checkEmployeeChangeStep(checkInput)

    updateEmployeeStep({ id: input.employee_id, status: "removed" })

    const groupInput = transform({ target }, ({ target }) => ({
      id: target.customer_group_id,
      remove: [target.customer_id],
    }))

    linkCustomersToCustomerGroupStep(groupInput)
    releaseLockStep({ key: lockKey })

    const eventData = transform({ input }, ({ input }) => ({
      id: input.employee_id,
      company_id: input.company_id,
    }))

    emitEventStep({ eventName: "employee.removed", data: eventData })

    return new WorkflowResponse({ id: input.employee_id })
  }
)
