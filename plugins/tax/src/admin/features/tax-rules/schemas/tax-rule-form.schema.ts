import { z } from "zod"
import type { TaxRule, TaxRuleFields, TaxRuleMeasure, TaxRuleMethod } from "../types"

export const METHODS: { value: TaxRuleMethod; label: string; description: string }[] = [
  { value: "percentage", label: "Percentage", description: "A share of the line's price." },
  { value: "flat", label: "Flat amount", description: "One amount per line, whatever the quantity." },
  { value: "per_unit", label: "Per unit", description: "An amount for every unit." },
  {
    value: "volume",
    label: "Volume tiers",
    description: "A per-unit amount that changes with quantity.",
  },
  {
    value: "per_measure",
    label: "Per weight or volume",
    description: "An amount per weight or volume of net content.",
  },
]

export const MEASURES: { value: TaxRuleMeasure; label: string; unit: string }[] = [
  { value: "weight", label: "Weight", unit: "g" },
  { value: "volume", label: "Volume", unit: "ml" },
]

export type TaxRuleScope = "all" | "specific"

// The fields each step of the create form owns, validated before moving on.
export const STEP_FIELDS = {
  details: ["name", "code"],
  calculation: ["method", "rate", "amount", "currency_code", "volume_tiers", "measure", "measure_quantity"],
  products: ["scope", "product_ids", "product_type_ids", "category_ids", "tag_ids"],
} as const satisfies Record<string, readonly (keyof TaxRuleFormValues)[]>

const positive = (message: string) =>
  z
    .string()
    .trim()
    .refine((value) => value !== "" && Number.isFinite(Number(value)) && Number(value) > 0, { message })

export const TaxRuleFormSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a name"),
    code: z.string().trim().min(1, "Enter a code"),
    method: z.enum(["percentage", "flat", "per_unit", "volume", "per_measure"]),
    rate: z.string(),
    amount: z.string(),
    currency_code: z.string(),
    volume_tiers: z.array(z.object({ min_quantity: z.string(), amount: z.string() })),
    measure: z.enum(["weight", "volume"]),
    measure_quantity: z.string(),
    product_ids: z.array(z.string()),
    product_type_ids: z.array(z.string()),
    category_ids: z.array(z.string()),
    tag_ids: z.array(z.string()),
    scope: z.enum(["all", "specific"]),
    priority: z.string().trim().refine((value) => /^\d+$/.test(value) && Number(value) <= 1000, {
      message: "Enter a whole number from 0 to 1000",
    }),
  })
  .superRefine((values, ctx) => {
    if (values.scope === "specific" && selectedTargets(values) === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["scope"],
        message: "Choose at least one product, product type, category or tag",
      })
    }
    const check = (path: string, schema: z.ZodType, value: unknown) => {
      const result = schema.safeParse(value)
      if (!result.success) {
        ctx.addIssue({ code: "custom", path: [path], message: result.error.issues[0]?.message ?? "Invalid" })
      }
    }
    if (values.method === "percentage") {
      check(
        "rate",
        positive("Enter a rate above 0").refine((value) => Number(value) <= 100, { message: "Enter 100 or less" }),
        values.rate
      )
      return
    }
    check("currency_code", z.string().min(1, "Choose a currency"), values.currency_code)
    if (values.method === "volume") {
      if (!values.volume_tiers.length) {
        ctx.addIssue({ code: "custom", path: ["volume_tiers"], message: "Add at least one tier" })
      }
      values.volume_tiers.forEach((tier, index) => {
        if (!/^\d+$/.test(tier.min_quantity.trim()) || Number(tier.min_quantity) < 1) {
          ctx.addIssue({ code: "custom", path: ["volume_tiers", index, "min_quantity"], message: "1 or more" })
        }
        if (!Number.isFinite(Number(tier.amount)) || tier.amount.trim() === "" || Number(tier.amount) < 0) {
          ctx.addIssue({ code: "custom", path: ["volume_tiers", index, "amount"], message: "0 or more" })
        }
      })
      const quantities = values.volume_tiers.map((tier) => Number(tier.min_quantity))
      if (new Set(quantities).size !== quantities.length) {
        ctx.addIssue({ code: "custom", path: ["volume_tiers"], message: "Each tier needs its own quantity" })
      }
      return
    }
    check("amount", positive("Enter an amount above 0"), values.amount)
    if (values.method === "per_measure") {
      check(
        "measure_quantity",
        z.string().trim().refine((value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 1000000, {
          message: "Enter a whole number from 1 to 1000000",
        }),
        values.measure_quantity
      )
    }
  })

// Product picks only count for per-measure rules: they're the only rules the form offers products for.
const selectedTargets = (values: {
  method: TaxRuleMethod
  product_ids: string[]
  product_type_ids: string[]
  category_ids: string[]
  tag_ids: string[]
}) =>
  (values.method === "per_measure" ? values.product_ids.length : 0) +
  values.product_type_ids.length +
  values.category_ids.length +
  values.tag_ids.length

export type TaxRuleFormValues = z.infer<typeof TaxRuleFormSchema>

const targetCount = (rule: TaxRule | undefined): number =>
  (rule?.applies_to?.product_ids?.length ?? 0) +
  (rule?.applies_to?.product_type_ids?.length ?? 0) +
  (rule?.applies_to?.category_ids?.length ?? 0) +
  (rule?.applies_to?.tag_ids?.length ?? 0)

export function toFormValues(rule: TaxRule | undefined, currency: string): TaxRuleFormValues {
  return {
    name: rule?.name ?? "",
    code: rule?.code ?? "",
    method: rule?.method ?? "percentage",
    rate: rule?.rate === null || rule?.rate === undefined ? "" : String(rule.rate),
    amount: rule?.amount === null || rule?.amount === undefined ? "" : String(rule.amount),
    currency_code: rule?.currency_code ?? currency,
    volume_tiers: (rule?.volume_tiers ?? [{ min_quantity: 1, amount: 0 }]).map((tier) => ({
      min_quantity: String(tier.min_quantity),
      amount: String(tier.amount),
    })),
    measure: rule?.measure ?? "weight",
    measure_quantity: rule?.measure_quantity ? String(rule.measure_quantity) : "100",
    product_ids: rule?.applies_to?.product_ids ?? [],
    product_type_ids: rule?.applies_to?.product_type_ids ?? [],
    category_ids: rule?.applies_to?.category_ids ?? [],
    tag_ids: rule?.applies_to?.tag_ids ?? [],
    scope: targetCount(rule) > 0 ? "specific" : "all",
    priority: String(rule?.priority ?? 0),
  }
}

// A saved rule's fields with only its priority changed, for reordering: the update route replaces every field.
export function withPriority(rule: TaxRule, priority: number): TaxRuleFields {
  return toTaxRuleBody({ ...toFormValues(rule, rule.currency_code ?? ""), priority: String(priority) })
}

// Only the fields the method uses: the API refuses the others.
export function toTaxRuleBody(values: TaxRuleFormValues): TaxRuleFields {
  const appliesTo = {
    ...(values.method === "per_measure" && values.product_ids.length ? { product_ids: values.product_ids } : {}),
    product_type_ids: values.product_type_ids,
    category_ids: values.category_ids,
    tag_ids: values.tag_ids,
  }
  const targeted = values.scope === "specific" && selectedTargets(values) > 0
  const base = {
    name: values.name.trim(),
    code: values.code.trim(),
    method: values.method,
    priority: Number(values.priority),
    applies_to: targeted ? appliesTo : null,
  }
  if (values.method === "percentage") {
    return { ...base, rate: Number(values.rate) }
  }
  if (values.method === "volume") {
    return {
      ...base,
      currency_code: values.currency_code,
      volume_tiers: values.volume_tiers.map((tier) => ({
        min_quantity: Number(tier.min_quantity),
        amount: Number(tier.amount),
      })),
    }
  }
  if (values.method === "per_measure") {
    return {
      ...base,
      currency_code: values.currency_code,
      amount: Number(values.amount),
      measure: values.measure,
      measure_quantity: Number(values.measure_quantity),
    }
  }
  return { ...base, currency_code: values.currency_code, amount: Number(values.amount) }
}
