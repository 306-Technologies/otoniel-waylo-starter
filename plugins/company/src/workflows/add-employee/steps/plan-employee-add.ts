import type { ICustomerModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getB2BSettings } from "@waylo-commerce/b2b-settings/settings"
import type { CompanyRole } from "@waylo-commerce/types"
import { employeeRuleError } from "../../../errors"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export type AddEmployeeInput = {
  company_id: string
  customer_id: string
  role?: CompanyRole
}

// Checks the company and customer exist and the customer isn't in a company,
// and picks the role: the one given, else the company's default role, else
// the tenant's. Read-only, so no compensation. The unique index on
// employee.customer_id still rejects a racing second add.
export const planEmployeeAddStep = createStep(
  "plan-employee-add",
  async (input: AddEmployeeInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const customers = container.resolve<ICustomerModuleService>(
      Modules.CUSTOMER
    )
    const company = await companies.retrieveCompany(input.company_id)
    await customers.retrieveCustomer(input.customer_id, { select: ["id"] })
    const [existing] = await companies.listEmployees(
      { customer_id: input.customer_id, status: ["invited", "active"] },
      { select: ["id"], take: 1 }
    )

    if (existing) {
      throw employeeRuleError("already_in_company")
    }

    const settings = await getB2BSettings(container)
    const role: CompanyRole =
      input.role ??
      company.settings_override?.["company.default_role"] ??
      settings["company.default_role"]

    return new StepResponse({
      role,
      customer_group_id: company.customer_group_id,
    })
  }
)
