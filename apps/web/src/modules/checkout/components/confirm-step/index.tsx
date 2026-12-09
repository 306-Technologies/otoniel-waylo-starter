import { Checkbox } from "@waylo-commerce/ui/components/checkbox"
import { CircleAlertIcon } from "lucide-react"
import { useSpending } from "@/lib/hooks/use-spending"
import CheckoutSection from "@/modules/checkout/components/checkout-section"
import PaymentButton from "@/modules/checkout/components/payment-button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import type { B2BCart, B2BCustomer } from "@/types"
import { useState } from "react"

/** The last checkout section: accept the terms, then place the order (or send it for approval). */
const ConfirmStep = ({
  cart,
  customer,
  step,
}: {
  cart: B2BCart
  customer: B2BCustomer | null
  step: number
}) => {
  const [agreed, setAgreed] = useState(false)
  const { spendLimitExceeded } = useSpending(cart, customer)

  return (
    <CheckoutSection step={step} title="Confirm" testId="confirm-step">
      <label className="flex items-center gap-2 text-ui text-muted-foreground">
        <Checkbox
          checked={agreed}
          onCheckedChange={(value) => setAgreed(value === true)}
          data-testid="terms-checkbox"
        />
        <span>
          I agree to the{" "}
          <LocalizedClientLink
            href="/terms-of-sale"
            target="_blank"
            className="font-medium text-foreground hover:underline"
          >
            terms of trade
          </LocalizedClientLink>
        </span>
      </label>

      {spendLimitExceeded ? (
        <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-ui">
          <CircleAlertIcon
            aria-hidden
            size={16}
            className="mt-0.5 shrink-0 text-destructive"
          />
          This order is over your spending limit. Ask your company to raise it
          before ordering.
        </p>
      ) : (
        <PaymentButton
          cart={cart}
          disabled={!agreed}
          data-testid="submit-order-button"
        />
      )}
    </CheckoutSection>
  )
}

export default ConfirmStep
