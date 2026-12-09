import { CartProvider, useCart } from "@/lib/context/cart-context"
import { convertToLocale } from "@/lib/util/money"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { BagIcon } from "@/modules/layout/components/icons"
import { B2BCart } from "@/types/global"

const CartLink = () => {
  const { cart } = useCart()
  const items = cart?.items ?? []
  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0)

  return (
    <LocalizedClientLink
      href="/cart"
      aria-label={`Cart, ${totalItems} items`}
      className="transition relative inline-flex w-fit items-center justify-center gap-2 overflow-hidden rounded-[calc(var(--radius)*2.5)] bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:shadow-focus"
      data-testid="nav-cart-link"
    >
      <BagIcon />
      <span className="hidden small:inline">
        {cart && items.length > 0
          ? convertToLocale({
              amount: cart.item_subtotal ?? 0,
              currency_code: cart.currency_code,
            })
          : "Cart"}
      </span>
      <span className="rounded-full bg-primary-foreground/15 px-[7px] py-0.5 font-mono text-[11px] font-semibold tabular-nums">
        {totalItems}
      </span>
    </LocalizedClientLink>
  )
}

/**
 * The header's cart link: subtotal and item count, going to /cart. Its CartProvider is also
 * what handles "add to cart" from product pages and blocks (`addToCartEventBus`), so the count
 * updates as items are added.
 */
export default function CartButton({ cart }: { cart: B2BCart | null }) {
  return (
    <CartProvider cart={cart}>
      <CartLink />
    </CartProvider>
  )
}
