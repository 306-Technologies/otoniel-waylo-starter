import { convertToLocale } from "@/lib/util/money"
import CartLineRow, { lineLabel } from "@/modules/cart/components/cart-line-row"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import Thumbnail from "@/modules/products/components/thumbnail"
import type { HttpTypes } from "@medusajs/types"
import { PencilIcon, PlusIcon } from "lucide-react"

const FOCUS = "outline-none focus-visible:shadow-focus"

/**
 * A product's lines in the cart (Figma "Cart page · Workshop"): thumbnail, title, units and the
 * product total over a table of its variants. "Edit options" and "Add another" open the product
 * page until the cart can change a line's variant itself.
 */
export default function CartProductGroup({
  items,
  currencyCode,
  disabled,
}: {
  items: HttpTypes.StoreCartLineItem[]
  currencyCode: string
  disabled?: boolean
}) {
  const first = items[0]
  if (!first) return null

  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: currencyCode })
  const href = `/products/${first.product_handle}`
  const units = items.reduce((sum, item) => sum + item.quantity, 0)
  const total = items.reduce(
    (sum, item) => sum + (item.subtotal ?? item.unit_price * item.quantity),
    0
  )
  const prices = new Set(items.map((item) => item.unit_price))
  const lowest = Math.min(...prices)
  // Cart lines don't carry option names ("Colour / Size"), so the column says "Variant".
  const hasOptions = items.some((item) => lineLabel(item))

  return (
    <section
      aria-label={first.product_title ?? undefined}
      className="cart-group rounded-3xl bg-card p-5 text-card-foreground"
      data-testid="cart-product-group"
    >
      <div className="flex items-start gap-4">
        <LocalizedClientLink
          href={href}
          className={`shrink-0 overflow-hidden rounded-xl ${FOCUS}`}
        >
          <Thumbnail
            thumbnail={first.thumbnail}
            size="square"
            type="full"
            className="size-20 bg-muted"
          />
        </LocalizedClientLink>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-1">
          <LocalizedClientLink
            href={href}
            className={`truncate text-base font-semibold hover:underline ${FOCUS}`}
          >
            {first.product_title}
          </LocalizedClientLink>
          <p className="text-sm text-muted-foreground">
            {units} {units === 1 ? "unit" : "units"}
          </p>
          {hasOptions && (
            <LocalizedClientLink
              href={href}
              className={`inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-primary hover:underline ${FOCUS}`}
            >
              <PencilIcon aria-hidden size={13} />
              Edit options
            </LocalizedClientLink>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 pt-1 text-right">
          <p className="font-display text-3xl/none">{money(total)}</p>
          <p className="text-sm text-muted-foreground">
            {prices.size > 1 ? "from " : ""}
            {money(lowest)} /each
          </p>
        </div>
      </div>

      <div className="mt-5 border-t border-border">
        <div
          aria-hidden
          className="cart-line cart-line-head label-mono border-b border-border py-2.5 text-muted-foreground"
        >
          <span className="cl-label">{hasOptions ? "Variant" : "Item"}</span>
          <span className="cl-sku">SKU</span>
          <span className="cl-unit text-right">Unit</span>
          <span className="cl-qty">Qty</span>
          <span className="cl-total text-right">Total</span>
          <span className="cl-remove" />
        </div>
        <ul>
          {items.map((item) => (
            <CartLineRow
              key={item.id}
              item={item}
              currencyCode={currencyCode}
              disabled={disabled}
            />
          ))}
        </ul>
        {hasOptions && (
          <LocalizedClientLink
            href={href}
            className={`mt-1 inline-flex items-center gap-1.5 rounded-sm border-t-0 py-2.5 text-sm font-medium hover:underline ${FOCUS}`}
          >
            <PlusIcon aria-hidden size={14} />
            Add another variant
          </LocalizedClientLink>
        )}
      </div>
    </section>
  )
}
