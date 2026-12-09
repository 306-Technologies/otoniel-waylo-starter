import { MedusaError } from "@medusajs/framework/utils"
import type { QuantityRuleErrorCode } from "./quantity-rules/quantities"

// Medusa keeps custom codes on 400 and 403 only, so rule failures are
// NOT_ALLOWED with the code from the store spec's Quantity Rules tag.
export function quantityRuleError(code: QuantityRuleErrorCode, message: string) {
  return new MedusaError(MedusaError.Types.NOT_ALLOWED, message, code)
}
