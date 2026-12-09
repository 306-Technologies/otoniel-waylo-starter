import {
  emitEventStep,
  linkCustomersToCustomerGroupStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createEmployeeStep } from "./steps/create-employee"
import { planEmployeeAddStep, type AddEmployeeInput } from "./steps/plan-employee-add"

// Makes an existing customer an active employee and adds them to the
// company's customer group, so the company's prices apply to them.
export const addEmployeeWorkflow = createWorkflow(
  "add-employee",
  function (input: AddEmployeeInput) {
    const plan = planEmployeeAddStep(input)
    const createInput = transform({ input, plan }, ({ input, plan }) => ({
      company_id: input.company_id,
      customer_id: input.customer_id,
      role: plan.role,
    }))
    const employee = createEmployeeStep(createInput)
    const groupInput = transform({ input, plan }, ({ input, plan }) => ({
      id: plan.customer_group_id,
      add: [input.customer_id],
    }))

    linkCustomersToCustomerGroupStep(groupInput)

    const eventData = transform({ employee, input }, ({ employee, input }) => ({
      id: employee.id,
      company_id: input.company_id,
    }))

    emitEventStep({ eventName: "employee.created", data: eventData })

    return new WorkflowResponse(employee)
  }
)
