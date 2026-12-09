import type { TaxRuleFormValues } from "./schemas/tax-rule-form.schema"
import type { TaxRule } from "./types"

type RuleAmounts = Pick<
  TaxRule,
  "method" | "rate" | "amount" | "currency_code" | "volume_tiers" | "measure" | "measure_quantity"
>

const unitOf = (measure: TaxRule["measure"]) => (measure === "volume" ? "ml" : "g")

const NO_MEASURE = { measure: null, measure_quantity: null }

const money = (amount: number | null, currency: string | null) =>
  amount === null ? "" : `${amount} ${(currency ?? "").toUpperCase()}`.trim()

export function describeTaxRule(rule: RuleAmounts): string {
  if (rule.method === "percentage") {
    return `${rule.rate ?? 0}%`
  }
  if (rule.method === "flat") {
    return `${money(rule.amount, rule.currency_code)} per line`
  }
  if (rule.method === "per_unit") {
    return `${money(rule.amount, rule.currency_code)} per unit`
  }
  if (rule.method === "per_measure") {
    return `${money(rule.amount, rule.currency_code)} per ${rule.measure_quantity ?? 0} ${unitOf(rule.measure)}`
  }
  return (rule.volume_tiers ?? [])
    .map(
      (tier) =>
        `from ${tier.min_quantity} ${tier.min_quantity === 1 ? "unit" : "units"}: ${money(tier.amount, rule.currency_code)} each`
    )
    .join(", ")
}

export function describeTargets(rule: TaxRule): string {
  const target = rule.applies_to
  const parts = [
    target?.product_ids?.length ? `${target.product_ids.length} products` : "",
    target?.product_type_ids?.length ? `${target.product_type_ids.length} product types` : "",
    target?.category_ids?.length ? `${target.category_ids.length} categories` : "",
    target?.tag_ids?.length ? `${target.tag_ids.length} tags` : "",
  ].filter(Boolean)
  return parts.length ? parts.join(", ") : "All products"
}

const num = (value: string): number | null => {
  const parsed = Number(value)
  return value.trim() !== "" && Number.isFinite(parsed) ? parsed : null
}

const fixed = (value: number, currency: string) => `${value.toFixed(2)} ${currency.toUpperCase()}`.trim()

// The form's values as a rule, or null until the selected method has what it needs.
export function formAmounts(values: TaxRuleFormValues): RuleAmounts | null {
  const currency = values.currency_code || null
  if (values.method === "percentage") {
    const rate = num(values.rate)
    return rate === null
      ? null
      : { method: "percentage", rate, amount: null, currency_code: null, volume_tiers: null, ...NO_MEASURE }
  }
  if (values.method === "volume") {
    const tiers = values.volume_tiers
      .map((tier) => ({ min_quantity: num(tier.min_quantity), amount: num(tier.amount) }))
      .filter((tier): tier is { min_quantity: number; amount: number } => tier.min_quantity !== null && tier.amount !== null)
      .sort((a, b) => a.min_quantity - b.min_quantity)
    return tiers.length
      ? { method: "volume", rate: null, amount: null, currency_code: currency, volume_tiers: tiers, ...NO_MEASURE }
      : null
  }
  const amount = num(values.amount)
  if (amount === null) {
    return null
  }
  const base = { method: values.method, rate: null, amount, currency_code: currency, volume_tiers: null }
  if (values.method !== "per_measure") {
    return { ...base, ...NO_MEASURE }
  }
  const quantity = num(values.measure_quantity)
  return quantity === null || quantity <= 0 ? null : { ...base, measure: values.measure, measure_quantity: quantity }
}

// A worked example of what the rule charges, so merchants can check it before saving.
export function describeExample(values: TaxRuleFormValues): string | null {
  const rule = formAmounts(values)
  if (!rule) {
    return null
  }
  const currency = rule.currency_code ?? ""
  if (rule.method === "percentage") {
    return `A line of 200.00 gets a tax line of ${((200 * (rule.rate ?? 0)) / 100).toFixed(2)}.`
  }
  if (rule.method === "flat") {
    return `Each matching line gets ${fixed(rule.amount ?? 0, currency)}, for any quantity.`
  }
  if (rule.method === "per_unit") {
    return `6 units → 6 × ${(rule.amount ?? 0).toFixed(2)} = ${fixed(6 * (rule.amount ?? 0), currency)}.`
  }
  if (rule.method === "per_measure") {
    const per = rule.measure_quantity ?? 1
    const content = per * 2
    const unit = unitOf(rule.measure)
    const each = (content / per) * (rule.amount ?? 0)
    return `A ${content} ${unit} variant → ${content} ÷ ${per} × ${(rule.amount ?? 0).toFixed(2)} = ${fixed(each, currency)} per unit, ${fixed(each * 10, currency)} for 10 units.`
  }
  const tiers = rule.volume_tiers ?? []
  return tiers
    .map(
      (tier) =>
        `${tier.min_quantity} ${tier.min_quantity === 1 ? "unit" : "units"} → ${tier.min_quantity} × ${tier.amount.toFixed(2)} = ${fixed(tier.min_quantity * tier.amount, currency)}`
    )
    .join("  ·  ")
}
