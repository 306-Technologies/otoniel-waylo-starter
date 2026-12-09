import { cn } from "@waylo-commerce/ui/lib/utils"
import { ArrowRightIcon, QuoteIcon } from "@/modules/layout/components/icons"
import { CircleAlertIcon, DownloadIcon, ReceiptTextIcon } from "lucide-react"
import { FEATURES } from "@/lib/features"

import { useCart } from "@/lib/context/cart-context"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { getCheckoutStep } from "@/lib/util/get-checkout-step"
import { convertToLocale } from "@/lib/util/money"
import CartToCsvButton from "@/modules/cart/components/cart-to-csv-button"
import PromotionCode from "@/modules/checkout/components/promotion-code"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { RequestQuoteConfirmation } from "@/modules/quotes/components/request-quote-confirmation"
import { RequestQuotePrompt } from "@/modules/quotes/components/request-quote-prompt"
import {
  B2BCustomer,
  EmployeeSpending,
  SpendingPeriod,
  StoreCompanyCredit,
} from "@/types"

const FOCUS = "outline-none focus-visible:shadow-focus"
const EASE = "ease-emphasized motion-reduce:transition-none"
const BUTTON = `inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${EASE} ${FOCUS}`
const SECONDARY = `${BUTTON} border border-border bg-card hover:bg-muted`

const PERIOD: Record<SpendingPeriod, string> = {
  none: "",
  daily: "daily",
  weekly: "weekly",
  monthly: "monthly",
  quarterly: "quarterly",
  yearly: "yearly",
}
const LEFT: Record<SpendingPeriod, string> = {
  none: "left",
  daily: "left today",
  weekly: "left this week",
  monthly: "left this month",
  quarterly: "left this quarter",
  yearly: "left this year",
}

const Row = ({
  label,
  value,
  className,
  testId,
}: {
  label: string
  value: string
  className?: string
  testId?: string
}) => (
  <div className="flex items-baseline justify-between gap-4 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className={cn("font-medium", className)} data-testid={testId}>
      {value}
    </span>
  </div>
)

/** Over the buyer's spending limit: what's left, the bar, and what checkout will do about it. */
const OverBudget = ({
  spending,
  blocked,
}: {
  spending: EmployeeSpending
  blocked: boolean
}) => {
  if (spending.limit === null) return null
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: spending.currency_code })
  const used = spending.limit
    ? Math.min(100, (spending.spent / spending.limit) * 100)
    : 100

  return (
    <div
      className="flex flex-col gap-2.5 rounded-2xl bg-primary/10 p-3.5 text-sm"
      data-testid="spending-summary"
    >
      <p className="flex items-center gap-2 font-semibold text-primary">
        <CircleAlertIcon aria-hidden size={15} />
        Over your {PERIOD[spending.period]} budget
      </p>
      <p className="text-muted-foreground">
        {money(spending.remaining ?? 0)} of {money(spending.limit)}{" "}
        {LEFT[spending.period]}.{" "}
        {blocked
          ? "Ask your company admin to raise your limit to check out."
          : "Checkout will send this order for approval before it ships."}
      </p>
      <div className="h-1 overflow-hidden rounded-full bg-primary/15">
        <div className="h-full bg-primary" style={{ width: `${used}%` }} />
      </div>
    </div>
  )
}

type SummaryProps = {
  customer: B2BCustomer | null
  spending: EmployeeSpending | null
  spendLimitExceeded: boolean
  credit: StoreCompanyCredit | null
}

/** The order summary column (Figma "Cart page · Workshop"). */
const Summary = ({
  customer,
  spending,
  spendLimitExceeded,
  credit,
}: SummaryProps) => {
  const { cart, isUpdatingCart } = useCart()

  if (!cart) return null

  const money = (amount: number | null | undefined) =>
    convertToLocale({ amount: amount ?? 0, currency_code: cart.currency_code })

  const checkoutStep = getCheckoutStep(cart)
  const checkoutPath = customer
    ? checkoutStep
      ? `/checkout?step=${checkoutStep}`
      : "/checkout"
    : "/account"

  const { isPendingApproval } = getCartApprovalStatus(cart)
  const units = cart.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0
  const overBudget =
    spending?.limit !== null &&
    spending?.remaining !== null &&
    spending !== null &&
    (cart.total ?? 0) > (spending.remaining ?? 0)

  // Quotes belong to a company and need `shop`. This only hides the button;
  // the backend checks it.
  const canRequestQuote =
    customer?.employee?.permissions.includes("shop") ?? false
  const quoteButton = (
    <button type="button" className={SECONDARY} disabled={isPendingApproval}>
      <QuoteIcon />
      Save as quote
    </button>
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-5 rounded-3xl bg-card p-6 text-card-foreground">
        <h2 className="label-mono text-muted-foreground">Order summary</h2>
        <div className="flex flex-col gap-3">
          <Row
            label={`Subtotal · ${units} ${units === 1 ? "unit" : "units"}`}
            value={money(cart.item_subtotal)}
            testId="cart-item-subtotal"
          />
          {!!cart.discount_total && (
            <Row
              label="Discount"
              value={`−${money(cart.discount_total)}`}
              className="text-success"
              testId="cart-discount"
            />
          )}
          <Row
            label="Shipping"
            value={
              cart.shipping_methods?.length
                ? money(cart.shipping_total)
                : "Calculated at checkout"
            }
            className={cn(
              !cart.shipping_methods?.length &&
                "font-normal text-muted-foreground"
            )}
            testId="cart-shipping"
          />
          <Row
            label="Taxes"
            value={money(cart.tax_total)}
            testId="cart-taxes"
          />
          {!!cart.gift_card_total && (
            <Row
              label="Gift card"
              value={`−${money(cart.gift_card_total)}`}
              className="text-success"
            />
          )}
        </div>

        <div className="flex items-end justify-between gap-4 border-t border-border pt-4">
          <div className="flex flex-col">
            <span className="font-semibold">Total</span>
            <span className="text-xs text-muted-foreground">
              incl. tax · {cart.currency_code.toUpperCase()}
            </span>
          </div>
          {isUpdatingCart ? (
            <div className="h-10 w-36 animate-pulse rounded-lg bg-muted" />
          ) : (
            <p
              className="font-display text-4xl/none small:text-5xl/none"
              data-testid="cart-total"
            >
              {money(cart.total)}
            </p>
          )}
        </div>

        {spending && overBudget && (
          <OverBudget spending={spending} blocked={spendLimitExceeded} />
        )}

        <PromotionCode cart={cart} />

        <div className="flex flex-col gap-2.5">
          {spendLimitExceeded ? (
            <button
              type="button"
              disabled
              className={`${BUTTON} bg-primary text-primary-foreground`}
            >
              Spending limit exceeded
            </button>
          ) : (
            <LocalizedClientLink
              href={checkoutPath}
              data-testid="checkout-button"
              className={`${BUTTON} bg-primary text-primary-foreground hover:bg-primary/90`}
            >
              {customer ? "Continue to checkout" : "Log in to check out"}
              <ArrowRightIcon />
            </LocalizedClientLink>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            {FEATURES.quotes && canRequestQuote && (
              <RequestQuoteConfirmation cart={cart}>
                {quoteButton}
              </RequestQuoteConfirmation>
            )}
            {FEATURES.quotes && !customer && (
              <RequestQuotePrompt>{quoteButton}</RequestQuotePrompt>
            )}
            <CartToCsvButton cart={cart} className={SECONDARY}>
              <DownloadIcon aria-hidden size={16} />
              Export CSV
            </CartToCsvButton>
          </div>
        </div>
      </div>

      {credit?.status === "active" && (
        <ul className="flex flex-col gap-3 rounded-3xl bg-card p-6 text-sm text-muted-foreground">
          <li className="flex items-center gap-2.5">
            <ReceiptTextIcon aria-hidden size={16} />
            Pay by invoice · Net {credit.terms_days} on your account
          </li>
        </ul>
      )}
    </div>
  )
}

export default Summary
