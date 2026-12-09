import { EmployeeSpending } from "@/types"

// A hint only: checkout runs the same check on the server (ADR 0004).
export function isOverSpendingLimit(
  cartTotal: number | undefined,
  spending: EmployeeSpending | null,
) {
  if (!spending || spending.remaining === null || cartTotal === undefined) {
    return false
  }

  return cartTotal > spending.remaining
}
