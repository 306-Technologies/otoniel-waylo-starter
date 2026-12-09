import { toast } from "@waylo-commerce/ui/components/toaster"
import type { AddToCartEventPayload } from "@/lib/context/cart-context"

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`

/** "2 × Crew Sweatshirt · M / Navy", "18 units · Crew Sweatshirt" or "18 units from 3 products". */
const summary = (lineItems: AddToCartEventPayload["lineItems"]) => {
  const units = lineItems.reduce((sum, line) => sum + line.quantity, 0)
  const products = new Set(
    lineItems.map((line) => line.productVariant.product.id)
  )
  const first = lineItems[0]?.productVariant

  if (lineItems.length === 1 && first) {
    const variant =
      first.title && first.title !== "Default variant"
        ? ` · ${first.title}`
        : ""
    return `${units} × ${first.product.title}${variant}`
  }
  if (products.size === 1 && first) {
    return `${plural(units, "unit")} · ${first.product.title}`
  }
  return `${plural(units, "unit")} from ${plural(products.size, "product")}`
}

/**
 * Confirms an add to cart once the cart has taken the items: the product's thumbnail, what was
 * added and a "View cart" action.
 */
export const toastAddedToCart = ({
  lineItems,
  onViewCart,
}: {
  lineItems: AddToCartEventPayload["lineItems"]
  onViewCart: () => void
}) => {
  const thumbnail = lineItems[0]?.productVariant.product.thumbnail

  toast.success("Added to cart", {
    description: summary(lineItems),
    icon: thumbnail ? (
      <img
        src={thumbnail}
        alt=""
        className="size-12 rounded-lg bg-muted object-cover"
      />
    ) : undefined,
    action: { label: "View cart", onClick: onViewCart },
    // Sonner's own CSS fixes the icon slot at 16px; the thumbnail needs the room.
    classNames: thumbnail ? { icon: "!m-0 !size-12" } : undefined,
  })
}
