import {
  createCustomerGroupsStep,
  emitEventStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { AdminCreateCompany } from "../../schemas/companies"
import { pickCustomerGroupNameStep } from "../shared-steps/pick-customer-group-name"
import { createCompanyStep } from "./steps/create-company"
import { resolveCompanyCurrencyStep } from "../shared-steps/resolve-company-currency"

// Creates a company and the customer group its buyers join, so group price
// lists and promotions apply to them. Each step rolls back on failure.
export const createCompanyWorkflow = createWorkflow(
  "create-company",
  function (input: AdminCreateCompany) {
    const currencyCode = resolveCompanyCurrencyStep({
      currency_code: input.currency_code,
    })
    const groupName = pickCustomerGroupNameStep({ name: input.name })
    const groupInput = transform({ groupName }, ({ groupName }) => [
      { name: groupName },
    ])
    const groups = createCustomerGroupsStep(groupInput)
    const companyInput = transform(
      { input, currencyCode, groups },
      ({ input, currencyCode, groups }) => ({
        ...input,
        currency_code: currencyCode,
        customer_group_id: groups[0].id,
      })
    )
    const company = createCompanyStep(companyInput)
    const eventData = transform({ company }, ({ company }) => ({
      id: company.id,
    }))

    emitEventStep({ eventName: "company.created", data: eventData })

    return new WorkflowResponse(company)
  }
)
