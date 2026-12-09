import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { deleteTaxRuleStep } from "./steps/delete-tax-rule"

// New tax calculations stop applying the rule; tax lines already on carts and
// orders stay until they are recalculated.
export const deleteTaxRuleWorkflow = createWorkflow("delete-tax-rule", function (id: string) {
  deleteTaxRuleStep(id)
  return new WorkflowResponse({ id })
})
