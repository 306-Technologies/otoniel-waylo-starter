import { formatDateAndTime } from "@waylo-commerce/utils"

import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import type { SavedCart } from "@/types/saved-cart"

import SavedCartActions from "./saved-cart-actions"

const ownerName = (savedCart: SavedCart) =>
  [savedCart.owner.first_name, savedCart.owner.last_name].filter(Boolean).join(" ") || "A colleague"

const SavedCartsList = ({ savedCarts, inCompany }: { savedCarts: SavedCart[]; inCompany: boolean }) => {
  if (!savedCarts.length) {
    return (
      <p className="text-sm text-muted-foreground" data-testid="saved-carts-empty">
        No saved carts yet. Use “Save for later” on your cart to keep one.
      </p>
    )
  }

  return (
    <ul className="flex flex-col" data-testid="saved-carts">
      {savedCarts.map((savedCart) => (
        <li
          key={savedCart.id}
          className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4 first:pt-0 last:border-0"
        >
          <div className="flex min-w-0 flex-col gap-0.5">
            <LocalizedClientLink
              href={`/account/saved-carts/${savedCart.id}`}
              className="truncate font-semibold hover:underline"
            >
              {savedCart.name}
            </LocalizedClientLink>
            <span className="text-xs text-muted-foreground">
              {savedCart.item_count} item{savedCart.item_count === 1 ? "" : "s"} ·{" "}
              {savedCart.is_owner ? "Yours" : `Shared by ${ownerName(savedCart)}`} · Updated{" "}
              {formatDateAndTime(savedCart.updated_at)}
            </span>
          </div>
          <SavedCartActions savedCart={savedCart} inCompany={inCompany} />
        </li>
      ))}
    </ul>
  )
}

export default SavedCartsList
