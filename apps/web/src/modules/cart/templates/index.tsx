import { useCart } from "@/lib/context/cart-context"
import { useSpending } from "@/lib/hooks/use-spending"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import ApprovalStatusBanner from "@/modules/cart/components/approval-status-banner"
import EmptyCartMessage from "@/modules/cart/components/empty-cart-message"
import SaveCartButton from "@/modules/cart/components/save-cart-button"
import AiSlot from "@/modules/ai-slots/ai-slot"
import { FEATURES } from "@/lib/features"
import ItemsTemplate from "@/modules/cart/templates/items"
import Summary from "@/modules/cart/templates/summary"
import { StoreCompanyCredit } from "@/types"
import { B2BCustomer } from "@/types/global"
import { Trash2Icon } from "lucide-react"

const FOCUS = "outline-none focus-visible:shadow-focus"

/** The cart page (Figma "Cart page · Workshop"): title bar, product groups, order summary. */
const CartTemplate = ({
  customer,
  credit,
}: {
  customer: B2BCustomer | null
  credit: StoreCompanyCredit | null
}) => {
  const { cart, handleEmptyCart } = useCart()

  const { spending, spendLimitExceeded } = useSpending(cart, customer)

  if (!cart?.items?.length) {
    return (
      <div
        className="content-container py-6 small:py-12"
        data-testid="cart-container"
      >
        <EmptyCartMessage />
      </div>
    )
  }

  const { isPendingApproval } = getCartApprovalStatus(cart)

  return (
    <div
      className="content-container flex flex-col gap-4 pb-4 small:pb-8"
      data-testid="cart-container"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-card px-6 py-6 text-card-foreground small:px-8 small:py-7">
        <h1 className="heading-section">Your cart</h1>
        <div className="flex flex-wrap gap-2">
          {FEATURES.savedCarts && customer && <SaveCartButton disabled={isPendingApproval} />}
          <button
            type="button"
            onClick={handleEmptyCart}
            disabled={isPendingApproval}
            className={`inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}
          >
            <Trash2Icon aria-hidden size={15} />
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 small:grid-cols-cart">
        <div className="flex min-w-0 flex-col gap-4">
          {cart.b2b_status && <ApprovalStatusBanner cart={cart} />}
          <ItemsTemplate cart={cart} />
        </div>
        <div className="small:sticky small:top-4">
          <Summary
            customer={customer}
            spending={spending}
            spendLimitExceeded={spendLimitExceeded}
            credit={credit}
          />
        </div>
      </div>
      <AiSlot
        slot={{
          placement: "cart",
          cart_id: cart.id,
          variant_ids: (cart.items ?? []).flatMap((item) => (item.variant_id ? [item.variant_id] : [])),
        }}
      />
    </div>
  )
}

export default CartTemplate
