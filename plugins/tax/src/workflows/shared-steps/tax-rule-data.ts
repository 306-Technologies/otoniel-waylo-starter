import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import { TAX_RULE_MODULE } from "../../modules/tax-rule"
import type TaxRuleModuleService from "../../modules/tax-rule/service"
import type { AppliesTo, TaxMeasure, TaxMethod, VolumeTier } from "../../tax/types"

export const taxRuleService = (container: MedusaContainer) =>
  container.resolve<TaxRuleModuleService>(TAX_RULE_MODULE)

export type TaxRuleFields = {
  name: string
  code: string
  method: TaxMethod
  rate?: number
  amount?: number
  currency_code?: string
  volume_tiers?: VolumeTier[]
  measure?: TaxMeasure
  measure_quantity?: number
  applies_to?: AppliesTo | null
  priority: number
}

const usesAmount = (method: TaxMethod) => method === "flat" || method === "per_unit" || method === "per_measure"

// What the rule stores: the fields its method doesn't use are cleared, and
// tiers are kept in quantity order.
export const toTaxRuleData = (fields: TaxRuleFields) => ({
  name: fields.name,
  code: fields.code,
  method: fields.method,
  rate: fields.method === "percentage" ? fields.rate ?? null : null,
  amount: usesAmount(fields.method) ? fields.amount ?? null : null,
  currency_code: fields.method === "percentage" ? null : fields.currency_code ?? null,
  volume_tiers:
    fields.method === "volume"
      ? { tiers: [...(fields.volume_tiers ?? [])].sort((a, b) => a.min_quantity - b.min_quantity) }
      : null,
  measure: fields.method === "per_measure" ? fields.measure ?? null : null,
  measure_quantity: fields.method === "per_measure" ? fields.measure_quantity ?? null : null,
  applies_to: fields.applies_to ?? null,
  priority: fields.priority,
})

export async function retrieveTaxRuleOrThrow(container: MedusaContainer, id: string) {
  const [rule] = await taxRuleService(container).listTaxRules({ id })
  if (!rule) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Tax rule with id ${id} was not found`)
  }
  return rule
}
