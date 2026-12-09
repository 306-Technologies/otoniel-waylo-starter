import type { BigNumberValue } from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"
import type { AdminApiComponents } from "@waylo-commerce/types"
import type { CompanyNetTerms } from "./get-company-net-terms"

export type CompanyCreditBalance =
  AdminApiComponents["schemas"]["CompanyCreditBalance"]

export type NetTermsOrderRow = {
  order_id: string
  display_id: number
  status: string
  currency_code: string
  total: BigNumberValue
  // Medusa's order summary: current total minus captures, plus refunds.
  pending_difference: BigNumberValue
  placed_at: Date
  due_at: Date
}

export type NetTermsBreach = "net_terms_overdue" | "credit_limit_exceeded"

const toNumber = (value: BigNumberValue): number =>
  MathBN.convert(value).toNumber()

// Nothing left to pay: balances can skip the order until it changes again.
export function isSettled(
  order: Pick<NetTermsOrderRow, "status" | "pending_difference">
): boolean {
  return order.status === "canceled" || MathBN.lte(order.pending_difference, 0)
}

export function summarizeNetTerms(
  credit: Pick<CompanyNetTerms, "credit_limit" | "currency_code">,
  orders: NetTermsOrderRow[],
  now: Date
): CompanyCreditBalance {
  const invoices = orders
    .filter((order) => order.status !== "canceled")
    .map((order) => ({
      order_id: order.order_id,
      display_id: order.display_id,
      currency_code: order.currency_code,
      total: toNumber(order.total),
      outstanding: toNumber(MathBN.max(order.pending_difference, 0)),
      placed_at: order.placed_at.toISOString(),
      due_at: order.due_at.toISOString(),
      overdue: order.due_at.getTime() < now.getTime(),
    }))
    .filter((invoice) => invoice.outstanding > 0)
    .sort((a, b) => a.due_at.localeCompare(b.due_at))

  const openBalance = invoices
    .filter((invoice) => invoice.currency_code === credit.currency_code)
    .reduce(
      (sum, invoice) => MathBN.add(sum, invoice.outstanding),
      MathBN.convert(0)
    )
    .toNumber()

  return {
    currency_code: credit.currency_code,
    credit_limit: credit.credit_limit,
    open_balance: openBalance,
    credit_left:
      credit.credit_limit === null
        ? null
        : Math.max(
            0,
            MathBN.sub(credit.credit_limit, openBalance).toNumber()
          ),
    overdue: invoices.some((invoice) => invoice.overdue),
    invoices,
  }
}

// Whether a new invoice order of `cart_total` in `currency_code` may be
// placed. No limit, or a cart in another currency than the limit, leaves
// nothing to spend.
export function evaluateNetTerms(
  balance: CompanyCreditBalance,
  cart: { total: number; currency_code: string }
): NetTermsBreach | null {
  if (balance.overdue) {
    return "net_terms_overdue"
  }

  if (
    balance.credit_limit === null ||
    balance.currency_code !== cart.currency_code.toLowerCase()
  ) {
    return "credit_limit_exceeded"
  }

  const after = MathBN.add(balance.open_balance, cart.total)
  return MathBN.gt(after, balance.credit_limit) ? "credit_limit_exceeded" : null
}
