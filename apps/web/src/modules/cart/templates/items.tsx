import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import CartProductGroup from "@/modules/cart/components/cart-product-group"
import { B2BCart } from "@/types/global"
import type { StoreCartLineItem } from "@medusajs/types"

/** The cart's lines grouped by product, in the order each product was first added. */
const byProduct = (items: StoreCartLineItem[]) => {
  const groups = new Map<string, StoreCartLineItem[]>()
  for (const item of items) {
    const key = item.product_id ?? item.id
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return [...groups.values()]
}

const ItemsTemplate = ({ cart }: { cart: B2BCart }) => {
  const { isPendingApproval } = getCartApprovalStatus(cart)

  return (
    <div className="flex flex-col gap-4">
      {byProduct(cart.items ?? []).map((items) => (
        <CartProductGroup
          key={items[0]?.product_id ?? items[0]?.id}
          items={items}
          currencyCode={cart.currency_code}
          disabled={isPendingApproval}
        />
      ))}
    </div>
  )
}

export default ItemsTemplate
