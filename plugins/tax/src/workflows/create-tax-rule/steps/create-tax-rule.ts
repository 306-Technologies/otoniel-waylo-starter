import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { type TaxRuleFields, taxRuleService, toTaxRuleData } from "../../shared-steps/tax-rule-data"

export type CreateTaxRuleInput = TaxRuleFields & { tax_region_id: string }

export const createTaxRuleStep = createStep(
  "create-tax-rule",
  async (input: CreateTaxRuleInput, { container }) => {
    const rule = await taxRuleService(container).createTaxRules({
      tax_region_id: input.tax_region_id,
      ...toTaxRuleData(input),
    })
    return new StepResponse({ id: rule.id }, rule.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await taxRuleService(container).deleteTaxRules(id)
  }
)
