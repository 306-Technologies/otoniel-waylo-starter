import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { type CreateTaxRuleInput, createTaxRuleStep } from "./steps/create-tax-rule"
import { validateTaxRegionStep } from "./steps/validate-tax-region"

// Adds a tax to a tax region. It applies once the region uses the tax rules
// provider.
export const createTaxRuleWorkflow = createWorkflow("create-tax-rule", function (input: CreateTaxRuleInput) {
  const regionId = transform({ input }, ({ input }) => input.tax_region_id)
  validateTaxRegionStep(regionId)
  const rule = createTaxRuleStep(input)
  return new WorkflowResponse(rule)
})
