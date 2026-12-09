import {
  deleteCustomerGroupStep,
  emitEventStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { loadCompanyForDeleteStep } from "./steps/load-company-for-delete"
import { removeEmployeesStep } from "./steps/remove-employees"
import { softDeleteCompanyStep } from "./steps/soft-delete-company"
import { softDeleteCompanyAddressesStep } from "./steps/soft-delete-company-addresses"

// Deletes a company and cleans up after it: employees are set to removed (so
// their customers can join another company), addresses are deleted, and the
// customer group goes, so its price lists stop applying. Customers and
// orders stay, and orders keep their company link for history.
export const deleteCompanyWorkflow = createWorkflow(
  "delete-company",
  function (input: { id: string }) {
    const company = loadCompanyForDeleteStep(input)
    const employeeIds = transform({ company }, ({ company }) => company.employee_ids)
    const addressIds = transform({ company }, ({ company }) => company.address_ids)
    const groupIds = transform({ company }, ({ company }) => [
      company.customer_group_id,
    ])
    const companyId = transform({ company }, ({ company }) => company.id)

    const removed = removeEmployeesStep(employeeIds)
    softDeleteCompanyAddressesStep(addressIds)
    deleteCustomerGroupStep(groupIds)
    softDeleteCompanyStep(companyId)

    const employeeEvents = transform(
      { removed, companyId },
      ({ removed, companyId }) =>
        removed.map((id) => ({ id, company_id: companyId }))
    )
    const companyEvent = transform({ companyId }, ({ companyId }) => ({
      id: companyId,
    }))

    emitEventStep({
      eventName: "employee.removed",
      data: employeeEvents,
    }).config({ name: "emit-employees-removed" })
    emitEventStep({ eventName: "company.deleted", data: companyEvent }).config({
      name: "emit-company-deleted",
    })

    return new WorkflowResponse({ id: companyId })
  }
)
