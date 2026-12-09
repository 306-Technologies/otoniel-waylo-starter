import { cn } from "@waylo-commerce/ui/lib/utils"
import AiSlot from "@/modules/ai-slots/ai-slot"
import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import { FEATURES } from "@/lib/features"
import CartButton from "@/modules/cart/components/cart-button"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import {
  MenuIcon,
  QuoteIcon,
  UserIcon,
} from "@/modules/layout/components/icons"
import Search from "@/modules/layout/components/search"
import { RequestQuoteConfirmation } from "@/modules/quotes/components/request-quote-confirmation"
import { RequestQuotePrompt } from "@/modules/quotes/components/request-quote-prompt"
import type { B2BCart, B2BCustomer } from "@/types/global"
import { useState } from "react"
const ACTION =
  "flex items-center gap-1.5 rounded-[calc(var(--radius)*2.5)] px-2 py-2 text-sm font-medium text-foreground hover:bg-muted"

/** Search, quote, account and cart, above the page content. */
export default function TopBar({
  regionId,
  customer,
  cart,
  onOpenMenu,
  menuButtonClassName,
}: {
  regionId?: string
  customer: B2BCustomer | null
  cart: B2BCart | null
  onOpenMenu: () => void
  /** Hides the menu button when the sidebar is already showing. */
  menuButtonClassName?: string
}) {
  const [searchOpen, setSearchOpen] = useState(false)
  const { canOrder, signInToView } = useCatalogAccess()
  const canQuote =
    FEATURES.quotes &&
    canOrder &&
    (!customer || customer.employee?.permissions.includes("shop"))

  // Company employees need `shop` to check out; customers without a company can always buy.
  const canShop =
    canOrder &&
    (!customer?.employee || customer.employee.permissions.includes("shop"))

  const quoteButton = (
    <button type="button" className={ACTION}>
      <QuoteIcon />
      <span className="hidden small:inline">Quote</span>
    </button>
  )

  return (
    <header
      // Relative: the open search panel hangs below it.
      className={cn(
        "relative flex items-center gap-3 rounded-[calc(var(--radius)*4.5)] bg-card p-2 text-card-foreground shadow-[0px_10px_30px_-10px_rgba(26,20,13,0.06),0px_1px_2px_0px_rgba(26,20,13,0.05)] small:gap-6",
        searchOpen && "rounded-b-none"
      )}
    >
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        title="Open menu"
        className={cn(ACTION, "shrink-0", menuButtonClassName)}
      >
        <MenuIcon />
      </button>

      <div className="min-w-0 flex-1">
        {!signInToView && (
          <Search
            regionId={regionId}
            signedIn={!!customer}
            canShop={canShop}
            open={searchOpen}
            onOpenChange={setSearchOpen}
          />
        )}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1 small:gap-4">
        {canQuote &&
          (customer && cart?.items && cart.items.length > 0 ? (
            <RequestQuoteConfirmation cart={cart}>
              {quoteButton}
            </RequestQuoteConfirmation>
          ) : (
            <RequestQuotePrompt signedIn={!!customer}>
              {quoteButton}
            </RequestQuotePrompt>
          ))}

        <AiSlot slot={{ placement: "header" }} compact />

        <LocalizedClientLink href="/account" className={ACTION}>
          <UserIcon />
          <span className="hidden small:inline">
            {customer ? "Account" : "Sign in"}
          </span>
        </LocalizedClientLink>

        {canOrder && <CartButton cart={cart} />}
      </div>
    </header>
  )
}
