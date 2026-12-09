import type { BigNumberInput } from "@medusajs/framework/types"
import { MathBN, MedusaError } from "@medusajs/framework/utils"

const ROUND_HALF_UP = 4

export function toDecimalAmount(amount: BigNumberInput): string {
  const value = MathBN.convert(amount)
  if (!value.isFinite() || value.lte(0)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "The payment amount must be greater than 0")
  }
  return value.toFixed(2, ROUND_HALF_UP)
}

export const sameAmount = (a: string, b: string): boolean => MathBN.eq(a, b)
