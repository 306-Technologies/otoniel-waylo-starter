import type { AdminApiComponents } from "@waylo-commerce/types"

export type VariantMeasure = AdminApiComponents["schemas"]["VariantMeasure"]
export type UpsertVariantMeasure = AdminApiComponents["schemas"]["AdminUpsertVariantMeasure"]

export type WeightUnit = "g" | "kg"
export type VolumeUnit = "ml" | "l"

const trim = (value: number) => Number(value.toFixed(6)).toString()

// Grams and millilitres are stored; kilograms and litres read better from 1000 up.
export const formatWeight = (grams: number): string => (grams >= 1000 ? `${trim(grams / 1000)} kg` : `${trim(grams)} g`)

export const formatVolume = (millilitres: number): string =>
  millilitres >= 1000 ? `${trim(millilitres / 1000)} L` : `${trim(millilitres)} ml`
