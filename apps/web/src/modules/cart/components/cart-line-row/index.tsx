import { cn } from "@waylo-commerce/ui/lib/utils"
import { useCart } from "@/lib/context/cart-context"
import { convertToLocale } from "@/lib/util/money"
import {
  fitQuantity,
  quantityRuleHint,
  quantityRule,
  stepQuantity,
} from "@/lib/util/order-quantity"
import AddNoteButton from "@/modules/cart/components/add-note-button"
import { MinusIcon, PlusIcon } from "@/modules/layout/components/icons"
import type { HttpTypes } from "@medusajs/types"
import { Trash2Icon } from "lucide-react"
import { useState } from "react"

const FOCUS = "outline-none focus-visible:shadow-focus"

/** The variant's title ("L / Navy"), or nothing for a product's only variant. */
export const lineLabel = (item: HttpTypes.StoreCartLineItem) =>
  item.variant_title && item.variant_title !== "Default variant"
    ? item.variant_title
    : ""

/** Most of the variant the cart can take, when its stock is tracked and was fetched. */
const maxOf = (item: HttpTypes.StoreCartLineItem) => {
  const variant = item.variant
  return variant?.manage_inventory &&
    !variant.allow_backorder &&
    typeof variant.inventory_quantity === "number"
    ? variant.inventory_quantity
    : Infinity
}

/**
 * One cart line in its product's table (Figma "Cart page · Workshop"): variant, SKU, unit price,
 * a quantity stepper, line total and remove. The columns collapse in narrow cards
 * (`.cart-line` in globals.css).
 */
export default function CartLineRow({
  item,
  currencyCode,
  disabled,
}: {
  item: HttpTypes.StoreCartLineItem
  currencyCode: string
  disabled?: boolean
}) {
  const { handleDeleteItem, handleUpdateCartQuantity } = useCart()
  // What the buyer is typing; null shows the cart's quantity.
  const [typed, setTyped] = useState<string | null>(null)
  const max = maxOf(item)
  const label = lineLabel(item) || item.product_title || ""
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: currencyCode })

  const rule = quantityRule(item.variant)
  const hint = quantityRuleHint(item.variant)

  const commit = (quantity: number) => {
    if (quantity < 1) {
      void handleDeleteItem(item.id)
      return
    }
    const next = fitQuantity(rule, quantity, max)
    if (next < 1 || next === item.quantity) return
    void handleUpdateCartQuantity(item.id, next)
  }

  return (
    <li className="cart-line border-b border-border/60 py-2.5 last:border-b-0">
      <span className="cl-label flex min-w-0 flex-col items-start gap-1">
        <span className="truncate text-sm font-semibold">{label}</span>
        {hint && (
          <span className="text-xs text-muted-foreground">{hint}</span>
        )}
        <AddNoteButton item={item} disabled={disabled} />
      </span>
      <span className="cl-sku truncate font-mono text-xs text-muted-foreground/80">
        {item.variant_sku}
      </span>
      <span className="cl-unit text-right font-mono text-sm text-muted-foreground">
        {money(item.unit_price)}
      </span>
      <span
        className={cn(
          "cl-qty flex h-9 items-center justify-between rounded-lg bg-muted",
          disabled && "pointer-events-none opacity-50"
        )}
      >
        <button
          type="button"
          onClick={() => commit(stepQuantity(rule, item.quantity, -1, max))}
          disabled={disabled}
          aria-label={`Fewer ${label}`}
          className={`flex h-full w-8 items-center justify-center rounded-l-lg disabled:opacity-40 ${FOCUS}`}
        >
          <MinusIcon size={14} />
        </button>
        <input
          inputMode="numeric"
          value={typed ?? item.quantity}
          disabled={disabled}
          onChange={(event) => setTyped(event.target.value.replace(/\D/g, ""))}
          onFocus={(event) => event.target.select()}
          onBlur={() => {
            if (typed !== null) commit(Number(typed) || 0)
            setTyped(null)
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur()
          }}
          aria-label={`Quantity of ${label}${
            item.variant_sku ? ` (${item.variant_sku})` : ""
          }`}
          className="h-full w-12 bg-transparent text-center font-mono text-sm font-medium outline-none"
        />
        <button
          type="button"
          onClick={() => commit(stepQuantity(rule, item.quantity, 1, max))}
          disabled={
            disabled ||
            stepQuantity(rule, item.quantity, 1, max) === item.quantity
          }
          aria-label={`More ${label}`}
          className={`flex h-full w-8 items-center justify-center rounded-r-lg disabled:opacity-40 ${FOCUS}`}
        >
          <PlusIcon size={14} />
        </button>
      </span>
      <span className="cl-total text-right font-mono text-sm font-semibold">
        {money(item.subtotal ?? item.unit_price * item.quantity)}
      </span>
      <button
        type="button"
        onClick={() => void handleDeleteItem(item.id)}
        disabled={disabled}
        aria-label={`Remove ${label}`}
        className={`cl-remove justify-self-end rounded-md p-1.5 text-muted-foreground transition-colors hover:text-destructive disabled:opacity-40 ${FOCUS}`}
        data-testid="product-delete-button"
      >
        <Trash2Icon aria-hidden size={15} />
      </button>
    </li>
  )
}
