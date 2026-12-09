import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { TAX_RULE_MODULE } from "../../modules/tax-rule"
import type TaxRuleModuleService from "../../modules/tax-rule/service"
import { toAppliesTo, toMeasure, toTiers } from "../../tax/load-rules"

export type TaxRule = AdminApiComponents["schemas"]["TaxRule"]

type TaxRuleRow = Awaited<ReturnType<TaxRuleModuleService["listTaxRules"]>>[number]

const numberOrNull = (value: unknown) => (value === null || value === undefined ? null : Number(value))

const toTaxRule = (row: TaxRuleRow): TaxRule => ({
  id: row.id,
  tax_region_id: row.tax_region_id,
  name: row.name,
  code: row.code,
  method: row.method,
  rate: numberOrNull(row.rate),
  amount: numberOrNull(row.amount),
  currency_code: row.currency_code,
  volume_tiers: toTiers(row.volume_tiers),
  measure: toMeasure(row.measure),
  measure_quantity: row.measure_quantity,
  applies_to: toAppliesTo(row.applies_to),
  priority: row.priority,
  created_at: new Date(row.created_at).toISOString(),
  updated_at: new Date(row.updated_at).toISOString(),
})

const service = (container: MedusaContainer) => container.resolve<TaxRuleModuleService>(TAX_RULE_MODULE)

export async function listTaxRules(
  container: MedusaContainer,
  filters: { tax_region_id?: string },
  pagination: { skip: number; take?: number }
): Promise<{ tax_rules: TaxRule[]; count: number }> {
  const [rows, count] = await service(container).listAndCountTaxRules(
    filters.tax_region_id ? { tax_region_id: filters.tax_region_id } : {},
    { skip: pagination.skip, take: pagination.take, order: { priority: "ASC", name: "ASC" } }
  )
  return { tax_rules: rows.map(toTaxRule), count }
}

export async function retrieveTaxRule(container: MedusaContainer, id: string): Promise<TaxRule> {
  const [row] = await service(container).listTaxRules({ id })
  if (!row) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Tax rule with id ${id} was not found`)
  }
  return toTaxRule(row)
}
