import {
  StatusBadge,
  type StatusBadgeColor,
} from "@waylo-commerce/ui/components/badge"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { CheckIcon, CircleAlertIcon, LockIcon, XIcon } from "lucide-react"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { convertToLocale } from "@/lib/util/money"
import CheckoutSection from "@/modules/checkout/components/checkout-section"
import type { B2BCart } from "@/types"
import type { ReactNode } from "react"

type State = {
  icon: ReactNode
  title: string
  text: string
  badge: { label: string; color: StatusBadgeColor }
  tone: "accent" | "success" | "muted"
}

/**
 * What the company's approval rules mean for this cart (Figma "Section/Approval"). Reads the
 * backend's b2b-status only; the backend decides.
 */
const ApprovalStep = ({ cart }: { cart: B2BCart }) => {
  const {
    status,
    isPendingApproval,
    needsApproval,
    isApproved,
    isRejected,
    isInvalidated,
  } = getCartApprovalStatus(cart)

  if (!status || (!status.approval.required && !status.approval.request)) {
    return null
  }

  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: cart.currency_code })
  const spending = status.spending
  const overBy =
    spending?.remaining != null ? cart.total - spending.remaining : null
  const reasons = status.approval.reasons

  const reasonText =
    reasons.includes("spending_limit") && spending?.remaining != null && overBy
      ? `It is ${money(overBy)} over the ${money(
          spending.remaining
        )} left in your budget.`
      : reasons.includes("spending_limit")
      ? "It goes over your spending limit."
      : "Its total needs your company's approval."

  const state: State = isPendingApproval
    ? {
        icon: <LockIcon size={16} />,
        title: "Waiting for an approver",
        text: "Your company's approvers have been asked. The cart is locked until they decide.",
        badge: { label: "Pending", color: "orange" },
        tone: "accent",
      }
    : isApproved
    ? {
        icon: <CheckIcon size={16} />,
        title: "Approved",
        text: "You can place the order now. Changing the cart needs a new approval.",
        badge: { label: "Approved", color: "green" },
        tone: "success",
      }
    : isRejected && !needsApproval
    ? {
        icon: <XIcon size={16} />,
        title: "Rejected",
        text: "Change the cart, then send it for approval again.",
        badge: { label: "Rejected", color: "red" },
        tone: "muted",
      }
    : {
        icon: <CircleAlertIcon size={16} />,
        title: isInvalidated
          ? "The cart changed, so it needs approval again"
          : isRejected
          ? "Rejected. Send the changed cart again"
          : "This order needs approval",
        text: `${reasonText} Nothing is ordered until it is approved.`,
        badge: { label: "Needs approval", color: "orange" },
        tone: "accent",
      }

  return (
    <CheckoutSection step={5} title="Approval" testId="approval-step">
      <div
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-2xl p-4",
          state.tone === "accent" && "bg-accent/60",
          state.tone === "success" && "bg-success/10",
          state.tone === "muted" && "bg-muted"
        )}
      >
        <span
          aria-hidden
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            state.tone === "accent" && "bg-primary text-primary-foreground",
            state.tone === "success" && "bg-success text-background",
            state.tone === "muted" && "bg-foreground text-background"
          )}
        >
          {state.icon}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-medium">{state.title}</span>
          <span className="text-ui text-muted-foreground">{state.text}</span>
        </span>
        <StatusBadge color={state.badge.color}>{state.badge.label}</StatusBadge>
      </div>
    </CheckoutSection>
  )
}

export default ApprovalStep
