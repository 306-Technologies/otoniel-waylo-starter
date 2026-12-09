import { Text } from "@waylo-commerce/ui/components/text"
import { CircleAlertIcon } from "lucide-react"
import { useSpending } from "@/lib/hooks/use-spending"
import PaymentButton from "@/modules/checkout/components/payment-button"
import Button from "@/modules/common/components/button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { STORE_NAME } from "@/lib/brand"
import { B2BCart, B2BCustomer } from "@/types"
const Review = ({
  cart,
  customer,
}: {
  cart: B2BCart
  customer: B2BCustomer | null
}) => {
  const { spendLimitExceeded } = useSpending(cart, customer)

  return (
    <div className="flex flex-col gap-y-2">
      <div className="flex items-start gap-x-1 w-full">
        <Text className="text-xs leading-5 text-muted-foreground mb-1">
          By completing this order, I agree to {STORE_NAME}&apos;s{" "}
          <LocalizedClientLink
            href="/terms-of-sale"
            className="hover:text-foreground"
            target="_blank"
          >
            Terms of Sale ↗
          </LocalizedClientLink>{" "}
          and{" "}
          <LocalizedClientLink
            href="/privacy-policy"
            className="hover:text-foreground"
            target="_blank"
          >
            Privacy Policy ↗
          </LocalizedClientLink>
        </Text>
      </div>
      {spendLimitExceeded ? (
        <>
          <div className="flex items-center gap-x-2 bg-muted p-3 rounded-md shadow-outline">
            <CircleAlertIcon
              size={16}
              className="text-destructive w-fit overflow-visible"
            />
            <p className="text-foreground text-xs">
              This order exceeds your spending limit.
              <br />
              Please contact your manager for approval.
            </p>
          </div>
          <Button className="w-full h-10 shadow-none" disabled>
            Place Order
          </Button>
        </>
      ) : (
        <PaymentButton cart={cart} data-testid="submit-order-button" />
      )}
    </div>
  )
}

export default Review
