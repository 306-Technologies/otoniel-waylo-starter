import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  checkEmployeeChange,
  type EmployeeChange,
  type EmployeeChangeActor,
} from "../../employees/owner-rules"
import { employeeRuleError } from "../../errors"
import { assertCompanyPermission } from "../../membership/assert-company-permission"
import { getCompanyMembership } from "../../membership/get-company-membership"
import { COMPANY_MODULE } from "../../modules/company"
import type CompanyModuleService from "../../modules/company/service"

export type CheckEmployeeChangeStepInput = {
  company_id: string
  employee_id: string
  change: EmployeeChange
  // Set when a buyer makes the change (store routes). Unset for merchants.
  actor_customer_id?: string
}

// Loads the employee and applies the permission and owner rules. Runs inside
// the company's employee lock, so the active owner count can't change under
// it. Read-only, so no compensation.
export const checkEmployeeChangeStep = createStep(
  "check-employee-change",
  async (input: CheckEmployeeChangeStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    let actor: EmployeeChangeActor = { kind: "merchant" }

    if (input.actor_customer_id) {
      const membership = assertCompanyPermission(
        await getCompanyMembership(container, input.actor_customer_id),
        { permission: "manage_employees", requireActiveCompany: true }
      )

      if (membership.company_id !== input.company_id) {
        throw notFound(input.employee_id)
      }

      actor = {
        kind: "employee",
        employee_id: membership.employee_id,
        role: membership.role,
      }
    }

    const company = await companies.retrieveCompany(input.company_id, {
      select: ["id", "customer_group_id"],
    })
    const [target] = await companies.listEmployees({
      id: input.employee_id,
      company: { id: input.company_id },
      status: ["invited", "active"],
    })

    if (!target) {
      throw notFound(input.employee_id)
    }

    const activeOwnerCount = await companies.listAndCountEmployees(
      { company: { id: input.company_id }, role: "owner", status: "active" },
      { select: ["id"] }
    ).then(([, count]) => count)
    const broken = checkEmployeeChange({
      actor,
      target,
      change: input.change,
      active_owner_count: activeOwnerCount,
    })

    if (broken) {
      throw employeeRuleError(broken)
    }

    return new StepResponse({
      customer_id: target.customer_id,
      customer_group_id: company.customer_group_id,
    })
  }
)

function notFound(employeeId: string) {
  return new MedusaError(
    MedusaError.Types.NOT_FOUND,
    `Employee with id ${employeeId} was not found`
  )
}
