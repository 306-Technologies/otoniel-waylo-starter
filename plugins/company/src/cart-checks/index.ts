import type { MedusaContainer } from "@medusajs/framework/types"
import type { CompanyMembership, OverLimitAction } from "@waylo-commerce/types"
import type { SpendingBreach } from "../spending/evaluate-spending"

export type CheckoutCheckInput = {
  cart: { id: string; currency_code: string; total: number }
  customer_id: string
  membership: CompanyMembership
  spending_breach: SpendingBreach | null
  over_limit_action: OverLimitAction
}

export type CheckoutCheck = (
  container: MedusaContainer,
  input: CheckoutCheckInput
) => Promise<void>

export type CartTransferCheck = (
  container: MedusaContainer,
  input: { cart_id: string; customer_id: string }
) => Promise<void>

export type CartItemsChange =
  | {
      action: "add"
      items: { variant_id?: string | null; quantity: number }[]
    }
  | { action: "update"; item_id: string; quantity?: number }
  | { action: "complete" }

// `cart_id` is null while a cart is being created with items.
export type CartItemsCheck = (
  container: MedusaContainer,
  input: { cart_id: string | null; change: CartItemsChange }
) => Promise<void>

type Registry = {
  checkout: CheckoutCheck[]
  transfer: CartTransferCheck[]
  items: CartItemsCheck[]
  handlesSpendingApproval: boolean
}

// Medusa allows one handler per workflow hook, and this plugin owns the
// add-to-cart, line item update, checkout and transfer hooks. Other plugins add their rules here. Kept on
// globalThis so every copy of this file shares one registry.
const KEY = Symbol.for("waylo-commerce.company.cart-checks")
const holder = globalThis as typeof globalThis & { [KEY]?: Registry }

function registry(): Registry {
  holder[KEY] ??= {
    checkout: [],
    transfer: [],
    items: [],
    handlesSpendingApproval: false,
  }
  return holder[KEY]
}

// `handlesSpendingApproval` tells the checkout hook that this check sends
// carts over a `require_approval` spending limit to approval, so the hook
// stops refusing them itself.
export function registerCheckoutCheck(
  check: CheckoutCheck,
  { handlesSpendingApproval = false }: { handlesSpendingApproval?: boolean } = {}
): void {
  const current = registry()
  current.checkout.push(check)
  current.handlesSpendingApproval ||= handlesSpendingApproval
}

export function registerCartTransferCheck(check: CartTransferCheck): void {
  registry().transfer.push(check)
}

// Runs when a cart is created with items, items are added or a line's
// quantity changes, and at checkout for every cart, company or not, before
// the company rules.
export function registerCartItemsCheck(check: CartItemsCheck): void {
  registry().items.push(check)
}

export function getCheckoutChecks(): readonly CheckoutCheck[] {
  return registry().checkout
}

export function getCartTransferChecks(): readonly CartTransferCheck[] {
  return registry().transfer
}

export function getCartItemsChecks(): readonly CartItemsCheck[] {
  return registry().items
}

export function spendingApprovalIsHandled(): boolean {
  return registry().handlesSpendingApproval
}
