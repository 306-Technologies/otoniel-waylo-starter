import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  retrieveTaxRuleOrThrow,
  type TaxRuleFields,
  taxRuleService,
  toTaxRuleData,
} from "../../shared-steps/tax-rule-data"

export type UpdateTaxRuleInput = TaxRuleFields & { id: string }

export const updateTaxRuleStep = createStep(
  "update-tax-rule",
  async ({ id, ...fields }: UpdateTaxRuleInput, { container }) => {
    const previous = await retrieveTaxRuleOrThrow(container, id)
    await taxRuleService(container).updateTaxRules({ id, ...toTaxRuleData(fields) })
    return new StepResponse({ id }, previous)
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    await taxRuleService(container).updateTaxRules({
      id: previous.id,
      name: previous.name,
      code: previous.code,
      method: previous.method,
      rate: previous.rate,
      amount: previous.amount,
      currency_code: previous.currency_code,
      volume_tiers: previous.volume_tiers,
      measure: previous.measure,
      measure_quantity: previous.measure_quantity,
      applies_to: previous.applies_to,
      priority: previous.priority,
    })
  }
)
