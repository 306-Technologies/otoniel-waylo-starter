import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { type UpdateTaxRuleInput, updateTaxRuleStep } from "./steps/update-tax-rule"

// Replaces a tax rule's fields; its tax region stays.
export const updateTaxRuleWorkflow = createWorkflow("update-tax-rule", function (input: UpdateTaxRuleInput) {
  const rule = updateTaxRuleStep(input)
  return new WorkflowResponse(rule)
})
