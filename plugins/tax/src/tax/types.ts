export type TaxMethod = "percentage" | "flat" | "per_unit" | "volume" | "per_measure"

export type TaxMeasure = "weight" | "volume"

// Volume tiers price each unit by how many units the line has: the tier with
// the highest `min_quantity` the line reaches applies to every unit.
export type VolumeTier = { min_quantity: number; amount: number }

// Empty or missing lists mean the rule applies to every product.
export type AppliesTo = {
  product_ids?: string[]
  product_type_ids?: string[]
  category_ids?: string[]
  tag_ids?: string[]
}

export type TaxRuleInput = {
  id: string
  name: string
  code: string
  method: TaxMethod
  rate: number | null
  amount: number | null
  currency_code: string | null
  volume_tiers: VolumeTier[] | null
  measure: TaxMeasure | null
  measure_quantity: number | null
  applies_to: AppliesTo | null
  priority: number
}

// The line's variant: net weight in grams, net volume in millilitres.
export type NetContent = { net_weight: number | null; net_volume: number | null }

export type TaxableLine = {
  id: string
  product_id: string
  product_type_id?: string | null
  quantity: number
  unit_price: number
  currency_code?: string | null
  net_content?: NetContent | null
}

export type ProductTargets = {
  type_id: string | null
  category_ids: string[]
  tag_ids: string[]
}

export type RuleTaxLine = {
  line_item_id: string
  rule_id: string
  name: string
  code: string
  rate: number
}
