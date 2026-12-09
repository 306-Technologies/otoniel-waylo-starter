import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getB2BSettings } from "@waylo-commerce/b2b-settings/settings"
import { employeeRuleError } from "../../../errors"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export type ValidateSignupStepInput = {
  // Set when the caller is a signed-in customer, unset for a registration token.
  customer_id?: string
  has_customer_details: boolean
}

// Checks the caller fits one of the two signup cases and picks the new
// company's status from the tenant setting. Read-only, so no compensation.
export const validateSignupStep = createStep(
  "validate-signup",
  async (input: ValidateSignupStepInput, { container }) => {
    if (!input.customer_id && !input.has_customer_details) {
      throw employeeRuleError("customer_required")
    }

    if (input.customer_id && input.has_customer_details) {
      throw employeeRuleError("customer_not_allowed")
    }

    if (input.customer_id) {
      const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
      const [existing] = await companies.listEmployees(
        { customer_id: input.customer_id, status: ["invited", "active"] },
        { select: ["id"], take: 1 }
      )

      if (existing) {
        throw employeeRuleError("already_in_company")
      }
    }

    const settings = await getB2BSettings(container)

    return new StepResponse({
      status: settings["company.signup_requires_approval"]
        ? ("pending" as const)
        : ("active" as const),
    })
  }
)
