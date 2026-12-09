import { z } from "zod"
import { tierProblem } from "../../../../price-tiers/tiers"
import type { PriceTier, SetPriceTiers } from "../types"

const WHOLE = /^\d+$/
const AMOUNT = /^\d+(\.\d+)?$/

const tierRow = z.object({
  min_quantity: z
    .string()
    .trim()
    .refine((value) => WHOLE.test(value) && Number(value) >= 1 && Number(value) <= 1000000, {
      message: "Enter a whole number from 1",
    }),
  max_quantity: z
    .string()
    .trim()
    .refine((value) => value === "" || (WHOLE.test(value) && Number(value) >= 1 && Number(value) <= 1000000), {
      message: "Enter a whole number, or leave empty",
    }),
  amount: z
    .string()
    .trim()
    .refine((value) => AMOUNT.test(value) && Number(value) > 0, { message: "Enter a price above 0" }),
})

const toRange = (row: z.infer<typeof tierRow>) => ({
  min_quantity: Number(row.min_quantity),
  max_quantity: row.max_quantity === "" ? null : Number(row.max_quantity),
})

export const PriceTierFormSchema = z
  .object({
    price_list_id: z.string().min(1, "Choose a price list"),
    currency_code: z.string().min(1, "Choose a currency"),
    tiers: z.array(tierRow).max(50),
  })
  .superRefine((values, ctx) => {
    const parsed = values.tiers.map((row) => tierRow.safeParse(row))
    if (parsed.some((result) => !result.success)) {
      return
    }
    const problem = tierProblem(values.tiers.map(toRange))
    if (problem) {
      ctx.addIssue({ code: "custom", path: ["tiers", problem.index, "min_quantity"], message: problem.message })
    }
  })

export type PriceTierFormValues = z.infer<typeof PriceTierFormSchema>
export type PriceTierRow = PriceTierFormValues["tiers"][number]

export const emptyTierRow = (): PriceTierRow => ({ min_quantity: "", max_quantity: "", amount: "" })

export const toTierRows = (tiers: PriceTier[]): PriceTierRow[] =>
  tiers.length
    ? tiers.map((tier) => ({
        min_quantity: String(tier.min_quantity),
        max_quantity: tier.max_quantity === null ? "" : String(tier.max_quantity),
        amount: String(tier.amount),
      }))
    : [emptyTierRow()]

export const toSetPriceTiers = (values: PriceTierFormValues): SetPriceTiers => ({
  price_list_id: values.price_list_id,
  currency_code: values.currency_code,
  tiers: values.tiers.map((row) => ({ ...toRange(row), amount: Number(row.amount) })),
})
