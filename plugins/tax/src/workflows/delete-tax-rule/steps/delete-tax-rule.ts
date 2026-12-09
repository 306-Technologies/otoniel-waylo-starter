import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { retrieveTaxRuleOrThrow, taxRuleService } from "../../shared-steps/tax-rule-data"

export const deleteTaxRuleStep = createStep(
  "delete-tax-rule",
  async (id: string, { container }) => {
    await retrieveTaxRuleOrThrow(container, id)
    await taxRuleService(container).softDeleteTaxRules(id)
    return new StepResponse(undefined, id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await taxRuleService(container).restoreTaxRules(id)
  }
)
