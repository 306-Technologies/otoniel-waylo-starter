import { z } from "zod"
import type { UpsertVariantMeasure, VariantMeasure, VolumeUnit, WeightUnit } from "../types"

const MAX = 100000000

const optionalPositive = z
  .string()
  .trim()
  .refine((value) => value === "" || (Number.isFinite(Number(value)) && Number(value) > 0), {
    message: "Enter a number above 0",
  })

const WEIGHT_FACTOR: Record<WeightUnit, number> = { g: 1, kg: 1000 }
const VOLUME_FACTOR: Record<VolumeUnit, number> = { ml: 1, l: 1000 }

// Six decimals keeps 0.0005 kg exact without float noise like 0.30000000000000004.
const toBase = (value: string, factor: number) => Number((Number(value) * factor).toFixed(6))

export const NetContentFormSchema = z
  .object({
    weight: optionalPositive,
    weight_unit: z.enum(["g", "kg"]),
    volume: optionalPositive,
    volume_unit: z.enum(["ml", "l"]),
  })
  .superRefine((values, ctx) => {
    if (values.weight !== "" && toBase(values.weight, WEIGHT_FACTOR[values.weight_unit]) > MAX) {
      ctx.addIssue({ code: "custom", path: ["weight"], message: "Too large" })
    }
    if (values.volume !== "" && toBase(values.volume, VOLUME_FACTOR[values.volume_unit]) > MAX) {
      ctx.addIssue({ code: "custom", path: ["volume"], message: "Too large" })
    }
  })

export type NetContentFormValues = z.infer<typeof NetContentFormSchema>

export const toFormValues = (measure: VariantMeasure | null): NetContentFormValues => ({
  weight: measure?.net_weight ? String(measure.net_weight) : "",
  weight_unit: "g",
  volume: measure?.net_volume ? String(measure.net_volume) : "",
  volume_unit: "ml",
})

export const isEmpty = (values: NetContentFormValues): boolean => values.weight === "" && values.volume === ""

export const toNetContentBody =(values: NetContentFormValues): UpsertVariantMeasure => ({
  net_weight: values.weight === "" ? null : toBase(values.weight, WEIGHT_FACTOR[values.weight_unit]),
  net_volume: values.volume === "" ? null : toBase(values.volume, VOLUME_FACTOR[values.volume_unit]),
})
