import { defaultCurrencies, MathBN } from "@medusajs/framework/utils"
import type {
  AppliesTo,
  ProductTargets,
  RuleTaxLine,
  TaxableLine,
  TaxRuleInput,
  VolumeTier,
} from "./types"

// Native tax lines carry only a rate, so a flat, per-unit or volume tax is
// turned into the rate that gives its amount on the line: amount ÷ line
// subtotal × 100. Rates are kept to 12 decimals; carts store them as a
// single-precision `real`, so the amount is exact once rounded to the
// currency's minor unit (see the unit tests).
const RATE_DECIMALS = 12

const has = (list: string[] | undefined) => Array.isArray(list) && list.length > 0

export function targetsEveryProduct(appliesTo: AppliesTo | null): boolean {
  return (
    !appliesTo ||
    (!has(appliesTo.product_ids) &&
      !has(appliesTo.product_type_ids) &&
      !has(appliesTo.category_ids) &&
      !has(appliesTo.tag_ids))
  )
}

export function needsNetContent(rules: TaxRuleInput[]): boolean {
  return rules.some((rule) => rule.method === "per_measure")
}

export function needsProductTargets(rules: TaxRuleInput[]): boolean {
  return rules.some((rule) => has(rule.applies_to?.category_ids) || has(rule.applies_to?.tag_ids))
}

export function ruleApplies(
  rule: TaxRuleInput,
  line: TaxableLine,
  product: ProductTargets | undefined
): boolean {
  if (targetsEveryProduct(rule.applies_to)) {
    return true
  }
  const target = rule.applies_to ?? {}
  const typeId = line.product_type_id ?? product?.type_id ?? null
  return (
    (target.product_ids ?? []).includes(line.product_id) ||
    (!!typeId && (target.product_type_ids ?? []).includes(typeId)) ||
    (product?.category_ids ?? []).some((id) => (target.category_ids ?? []).includes(id)) ||
    (product?.tag_ids ?? []).some((id) => (target.tag_ids ?? []).includes(id))
  )
}

export function volumeTierFor(tiers: VolumeTier[] | null, quantity: number): VolumeTier | undefined {
  return [...(tiers ?? [])]
    .sort((a, b) => b.min_quantity - a.min_quantity)
    .find((tier) => quantity >= tier.min_quantity)
}

const minorUnitDigits = (currency: string) => defaultCurrencies[currency.toUpperCase()]?.decimal_digits ?? 2

// net content × quantity ÷ measure_quantity × amount, rounded half up to the
// currency's minor unit: unlike entered amounts it is rarely a whole cent, and a
// half cent would otherwise land either way once stored as a `real` rate.
// Undefined when the variant has no net content of the rule's measure.
function measureAmount(rule: TaxRuleInput, line: TaxableLine, currency: string) {
  const content = rule.measure === "weight" ? line.net_content?.net_weight : line.net_content?.net_volume
  if (rule.amount === null || !rule.measure_quantity || !content || content <= 0) {
    return undefined
  }
  const amount = MathBN.div(MathBN.mult(MathBN.mult(content, line.quantity), rule.amount), rule.measure_quantity)
  return MathBN.convert(amount, minorUnitDigits(currency))
}

// The tax amount a rule puts on a line, in the line's currency. Undefined
// when the rule can't apply: an amount in another currency, or no tier
// reached.
export function ruleAmount(rule: TaxRuleInput, line: TaxableLine) {
  const subtotal = MathBN.mult(line.unit_price, line.quantity)
  if (rule.method === "percentage") {
    return rule.rate === null ? undefined : MathBN.div(MathBN.mult(subtotal, rule.rate), 100)
  }

  const currency = line.currency_code?.toLowerCase()
  if (!rule.currency_code || !currency || rule.currency_code.toLowerCase() !== currency) {
    return undefined
  }
  if (rule.method === "flat") {
    return rule.amount === null ? undefined : MathBN.convert(rule.amount)
  }
  if (rule.method === "per_unit") {
    return rule.amount === null ? undefined : MathBN.mult(rule.amount, line.quantity)
  }
  if (rule.method === "per_measure") {
    return measureAmount(rule, line, currency)
  }
  const tier = volumeTierFor(rule.volume_tiers, line.quantity)
  return tier ? MathBN.mult(tier.amount, line.quantity) : undefined
}

export function effectiveRate(rule: TaxRuleInput, line: TaxableLine): number | undefined {
  if (rule.method === "percentage") {
    return rule.rate ?? undefined
  }
  const subtotal = MathBN.mult(line.unit_price, line.quantity)
  const amount = ruleAmount(rule, line)
  if (amount === undefined || MathBN.lte(subtotal, 0)) {
    return undefined
  }
  return Number(MathBN.div(MathBN.mult(amount, 100), subtotal).toFixed(RATE_DECIMALS))
}

const byPriority = (a: TaxRuleInput, b: TaxRuleInput) =>
  a.priority - b.priority || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)

// Every rule that applies to a line becomes its own tax line, so one line can
// carry several taxes. Lower priority first.
export function calculateRuleTaxLines(
  lines: TaxableLine[],
  rules: TaxRuleInput[],
  products: Map<string, ProductTargets>
): RuleTaxLine[] {
  const ordered = [...rules].sort(byPriority)
  return lines.flatMap((line) =>
    ordered.flatMap((rule) => {
      if (!ruleApplies(rule, line, products.get(line.product_id))) {
        return []
      }
      const rate = effectiveRate(rule, line)
      return rate === undefined || rate <= 0
        ? []
        : [{ line_item_id: line.id, rule_id: rule.id, name: rule.name, code: rule.code, rate }]
    })
  )
}
