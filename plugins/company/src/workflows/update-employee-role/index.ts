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
import type { CompanyRole } from "@waylo-commerce/types"
import { checkEmployeeChangeStep } from "../shared-steps/check-employee-change"
import {
  EMPLOYEE_LOCK_TIMEOUT_SECONDS,
  EMPLOYEE_LOCK_TTL_SECONDS,
  employeeLockKey,
} from "../shared-steps/employee-lock"
import { updateEmployeeStep } from "../shared-steps/update-employee"

export type UpdateEmployeeRoleInput = {
  company_id: string
  employee_id: string
  role: CompanyRole
  actor_customer_id?: string
}

// Changes an employee's role under the owner rules. Holds the company's
// employee lock from the check to the write.
export const updateEmployeeRoleWorkflow = createWorkflow(
  "update-employee-role",
  function (input: UpdateEmployeeRoleInput) {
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
      change: { kind: "role" as const, role: input.role },
    }))

    checkEmployeeChangeStep(checkInput)

    const employee = updateEmployeeStep({
      id: input.employee_id,
      role: input.role,
    })

    releaseLockStep({ key: lockKey })

    const eventData = transform({ input }, ({ input }) => ({
      id: input.employee_id,
      company_id: input.company_id,
    }))

    emitEventStep({ eventName: "employee.updated", data: eventData })

    return new WorkflowResponse(employee)
  }
)
