import { Card } from "@waylo-commerce/ui/components/card"
import { Text } from "@waylo-commerce/ui/components/text"
import { CheckIcon, CircleAlertIcon, LockIcon, XIcon } from "lucide-react"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { getCheckoutStep } from "@/lib/util/get-checkout-step"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { B2BCart } from "@/types"
import { ApprovalReason } from "@/types/approval"
const REASON_TEXT: Record<ApprovalReason, string> = {
  threshold: "its total needs your company's approval",
  spending_limit: "it goes over your spending limit",
}

// Approval is requested on the review step, after addresses and shipping,
// so send the buyer to the first step still missing.
const CheckoutLink = ({ cart }: { cart: B2BCart }) => {
  const step = getCheckoutStep(cart)
  const next = step && step !== "payment" ? step : "review"

  return (
    <LocalizedClientLink
      href={`/checkout?step=${next}`}
      className="text-accent-foreground hover:text-foreground"
    >
      checkout
    </LocalizedClientLink>
  )
}

// Shows the backend's approval state for the cart (b2b-status).
const ApprovalStatusBanner = ({ cart }: { cart: B2BCart }) => {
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

  const reasons = status.approval.reasons
    .map((reason) => REASON_TEXT[reason])
    .join(" and ")

  return (
    <Card
      className="flex gap-2 self-stretch relative w-full h-fit overflow-hidden items-center"
      data-testid="approval-status-banner"
    >
      {isPendingApproval ? (
        <>
          <LockIcon className="w-4 h-4" />
          <Text className="text-left">
            This cart is waiting for approval, so it can&apos;t be changed.
          </Text>
        </>
      ) : isRejected && needsApproval ? (
        <>
          <XIcon className="w-4 h-4" />
          <Text className="text-left">
            Your approver rejected this cart. Change it, or request approval
            again at <CheckoutLink cart={cart} />.
          </Text>
        </>
      ) : isInvalidated && needsApproval ? (
        <>
          <CircleAlertIcon className="w-4 h-4" />
          <Text className="text-left">
            The cart changed after it was approved, so it needs approval again
            at <CheckoutLink cart={cart} />.
          </Text>
        </>
      ) : needsApproval ? (
        <>
          <CircleAlertIcon className="w-4 h-4" />
          <Text className="text-left">
            This cart needs approval before you can place the order, because{" "}
            {reasons}. Request it at <CheckoutLink cart={cart} />.
          </Text>
        </>
      ) : isApproved ? (
        <>
          <CheckIcon className="w-4 h-4" />
          <Text className="text-left">
            This cart is approved. You can place the order.
          </Text>
        </>
      ) : null}
    </Card>
  )
}

export default ApprovalStatusBanner
