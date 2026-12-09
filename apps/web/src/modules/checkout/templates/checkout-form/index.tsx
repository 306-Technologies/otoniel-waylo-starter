import ApprovalStep from "@/modules/checkout/components/approval-step"
import ConfirmStep from "@/modules/checkout/components/confirm-step"
import BillingAddress from "@/modules/checkout/components/billing-address"
import ContactDetails from "@/modules/checkout/components/contact-details"
import DeliveryAddress from "@/modules/checkout/components/delivery-address"
import DeliveryMethod from "@/modules/checkout/components/delivery-method"
import OrderContact from "@/modules/checkout/components/order-contact"
import Payment from "@/modules/checkout/components/payment"
import PaymentMethod from "@/modules/checkout/components/payment-method"
import Shipping from "@/modules/checkout/components/shipping"
import ShippingAddress from "@/modules/checkout/components/shipping-address"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import type { B2BCart, B2BCustomer, StoreCompanyCredit } from "@/types"
import type { HttpTypes } from "@medusajs/types"

/** Figma "Checkout page · Workshop": every section on one page, saved as the buyer picks. */
export default function CheckoutForm({
  cart,
  customer,
  credit,
  shippingMethods,
  paymentMethods,
}: {
  cart: B2BCart
  customer: B2BCustomer | null
  credit: StoreCompanyCredit | null
  shippingMethods: HttpTypes.StoreCartShippingOption[]
  paymentMethods: HttpTypes.StorePaymentProvider[]
}) {
  const { status, isPendingApproval, needsApproval } =
    getCartApprovalStatus(cart)
  // Approval is step 5 when the cart needs it, so Confirm follows it.
  const showsApproval =
    !!status?.approval.required || !!status?.approval.request

  // A guest has no saved addresses or company, so keeps the step-by-step forms.
  if (!customer) {
    return (
      <div className="flex flex-col gap-4">
        <ShippingAddress cart={cart} customer={customer} />
        <BillingAddress cart={cart} />
        <Shipping cart={cart} availableShippingMethods={shippingMethods} />
        <ContactDetails cart={cart} customer={customer} />
        {!needsApproval && !isPendingApproval && (
          <Payment cart={cart} availablePaymentMethods={paymentMethods} />
        )}
        <ConfirmStep cart={cart} customer={customer} step={5} />
      </div>
    )
  }

  // A cart waiting for approval can't change (the backend refuses it too).
  const locked = isPendingApproval

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <OrderContact customer={customer} credit={credit} />
      <DeliveryAddress cart={cart} customer={customer} locked={locked} />
      <DeliveryMethod cart={cart} options={shippingMethods} locked={locked} />
      <PaymentMethod
        cart={cart}
        methods={paymentMethods}
        credit={credit}
        locked={locked}
      />
      <ApprovalStep cart={cart} />
      <ConfirmStep
        cart={cart}
        customer={customer}
        step={showsApproval ? 6 : 5}
      />
    </div>
  )
}
