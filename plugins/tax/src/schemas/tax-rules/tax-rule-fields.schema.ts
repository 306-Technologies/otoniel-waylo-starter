import { z } from "@medusajs/framework/zod"

const ids = z.array(z.string().min(1).max(100)).max(200)

export const TaxRuleAppliesToSchema = z.strictObject({
  product_ids: ids.optional(),
  product_type_ids: ids.optional(),
  category_ids: ids.optional(),
  tag_ids: ids.optional(),
})

export const TaxRuleVolumeTierSchema = z.strictObject({
  min_quantity: z.number().int().min(1),
  amount: z.number().min(0),
})

export const TaxRuleFieldsShape = {
  name: z.string().trim().min(1).max(100),
  code: z.string().trim().min(1).max(50),
  method: z.enum(["percentage", "flat", "per_unit", "volume", "per_measure"]),
  rate: z.number().gt(0).max(100).optional(),
  amount: z.number().gt(0).optional(),
  currency_code: z
    .string()
    .regex(/^[a-zA-Z]{3}$/, "currency_code must be a three-letter currency code")
    .transform((code) => code.toLowerCase())
    .optional(),
  volume_tiers: z.array(TaxRuleVolumeTierSchema).min(1).max(20).optional(),
  measure: z.enum(["weight", "volume"]).optional(),
  measure_quantity: z.number().int().min(1).max(1000000).optional(),
  applies_to: TaxRuleAppliesToSchema.nullable().optional(),
  priority: z.number().int().min(0).max(1000).default(0),
}

type MethodFields = {
  method: "percentage" | "flat" | "per_unit" | "volume" | "per_measure"
  rate?: number
  amount?: number
  currency_code?: string
  volume_tiers?: { min_quantity: number; amount: number }[]
  measure?: "weight" | "volume"
  measure_quantity?: number
  applies_to?: { product_ids?: string[] } | null
}

const USES: Record<MethodFields["method"], (keyof Omit<MethodFields, "method">)[]> = {
  percentage: ["rate"],
  flat: ["amount", "currency_code"],
  per_unit: ["amount", "currency_code"],
  volume: ["volume_tiers", "currency_code"],
  per_measure: ["amount", "currency_code", "measure", "measure_quantity"],
}

const FIELDS = ["rate", "amount", "currency_code", "volume_tiers", "measure", "measure_quantity"] as const

// Each method needs exactly the fields it uses, so a rule can't carry a
// stray amount or rate that reads as if it applied.
export function checkMethodFields(rule: MethodFields, ctx: z.RefinementCtx): void {
  const uses = USES[rule.method]
  for (const field of FIELDS) {
    const present = rule[field] !== undefined
    if (uses.includes(field) && !present) {
      ctx.addIssue({ code: "custom", path: [field], message: `${field} is required for ${rule.method}` })
    }
    if (!uses.includes(field) && present) {
      ctx.addIssue({ code: "custom", path: [field], message: `${field} isn't used by ${rule.method}` })
    }
  }
  if (rule.method !== "per_measure" && rule.applies_to?.product_ids?.length) {
    ctx.addIssue({
      code: "custom",
      path: ["applies_to", "product_ids"],
      message: "product_ids is only used by per_measure",
    })
  }
  const quantities = (rule.volume_tiers ?? []).map((tier) => tier.min_quantity)
  if (new Set(quantities).size !== quantities.length) {
    ctx.addIssue({ code: "custom", path: ["volume_tiers"], message: "volume_tiers must have distinct min_quantity" })
  }
}
