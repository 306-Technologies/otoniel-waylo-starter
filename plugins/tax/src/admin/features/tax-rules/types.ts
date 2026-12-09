import type { AdminApiComponents } from "@waylo-commerce/types"

export type TaxRule = AdminApiComponents["schemas"]["TaxRule"]
export type TaxRuleMethod = TaxRule["method"]
export type TaxRuleMeasure = AdminApiComponents["schemas"]["TaxRuleMeasure"]
export type CreateTaxRule = AdminApiComponents["schemas"]["AdminCreateTaxRule"]
export type TaxRuleFields = Omit<CreateTaxRule, "tax_region_id">

export type TaxRuleList = { tax_rules: TaxRule[]; count: number; limit: number; offset: number }

export type TargetOption = { id: string; label: string }

export type TaxRegionSummary = {
  id: string
  country_code: string | null
  province_code: string | null
  provider_id: string | null
  is_province: boolean
  /** The provider Medusa uses for addresses in this region: the country's, for a state or province. */
  effective_provider_id: string | null
}

export const taxRegionLabel = (region: TaxRegionSummary): string =>
  [region.country_code, region.province_code].filter(Boolean).join(" / ").toUpperCase()
