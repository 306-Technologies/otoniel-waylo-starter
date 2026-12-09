import { cn } from "@waylo-commerce/ui/lib/utils"
import { getCartApprovalStatus } from "@/lib/util/get-cart-approval-status"
import { convertToLocale } from "@/lib/util/money"
import { LINK } from "@/modules/checkout/components/checkout-section"
import PromotionCode from "@/modules/checkout/components/promotion-code"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import type { B2BCart } from "@/types"
import type { ReactNode } from "react"

type ProductLine = {
  key: string
  title: string
  thumbnail: string | null
  units: number
  variants: number
  total: number
}

/** One row per product: its variants' units and totals added up. */
const productLines = (cart: B2BCart): ProductLine[] => {
  const lines = new Map<string, ProductLine>()
  for (const item of cart.items ?? []) {
    const key = item.product_id ?? item.id
    const line = lines.get(key) ?? {
      key,
      title: item.product_title ?? item.title,
      thumbnail: item.thumbnail ?? null,
      units: 0,
      variants: 0,
      total: 0,
    }
    line.units += item.quantity
    line.variants += 1
    line.total += item.total ?? 0
    lines.set(key, line)
  }
  return [...lines.values()]
}

const Row = ({
  label,
  children,
  tone,
}: {
  label: string
  children: ReactNode
  tone?: "success"
}) => (
  <div className="flex items-baseline justify-between gap-4 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className={cn("font-medium", tone === "success" && "text-success")}>
      {children}
    </span>
  </div>
)

/** Figma "Order summary": items and totals. The order button is in the Confirm section. */
const CheckoutSummary = ({ cart }: { cart: B2BCart }) => {
  const { isPendingApproval } = getCartApprovalStatus(cart)
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: cart.currency_code })
  const lines = productLines(cart)
  const units = lines.reduce((sum, line) => sum + line.units, 0)
  const shippingMethod = cart.shipping_methods?.at(-1)

  return (
    <aside className="flex flex-col gap-4 small:sticky small:top-4">
      <section
        aria-label="Order summary"
        className="flex flex-col gap-4 rounded-3xl bg-card p-6 text-card-foreground"
        data-testid="checkout-summary"
      >
        <div className="flex items-center justify-between">
          <span className="label-mono text-2xs">Order summary</span>
          {!isPendingApproval && (
            <LocalizedClientLink href="/cart" className={cn(LINK, "text-ui")}>
              Edit cart
            </LocalizedClientLink>
          )}
        </div>

        <ul className="flex flex-col gap-4">
          {lines.map((line) => (
            <li key={line.key} className="flex items-center gap-3">
              <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                {line.thumbnail && (
                  <img
                    src={line.thumbnail}
                    alt=""
                    className="size-full object-cover"
                  />
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">
                  {line.title}
                </span>
                <span className="text-xs text-muted-foreground">
                  {line.units} {line.units === 1 ? "unit" : "units"}
                  {line.variants > 1 && ` · ${line.variants} variants`}
                </span>
              </span>
              <span className="text-sm font-medium">{money(line.total)}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <Row label={`Subtotal · ${units} ${units === 1 ? "unit" : "units"}`}>
            {money(cart.item_subtotal ?? 0)}
          </Row>
          {!!cart.discount_total && (
            <Row label="Discounts" tone="success">
              −{money(cart.discount_total)}
            </Row>
          )}
          <Row
            label={
              shippingMethod ? `Shipping · ${shippingMethod.name}` : "Shipping"
            }
            tone={
              shippingMethod && !cart.shipping_total ? "success" : undefined
            }
          >
            {!shippingMethod
              ? "Not chosen yet"
              : cart.shipping_total
              ? money(cart.shipping_total)
              : "Free"}
          </Row>
          <Row label="Taxes">{money(cart.tax_total ?? 0)}</Row>
        </div>

        <PromotionCode cart={cart} />

        <div className="flex items-end justify-between gap-4 border-t border-border pt-4">
          <span className="flex flex-col">
            <span className="font-medium">Total</span>
            <span className="text-xs text-muted-foreground">
              incl. taxes · {cart.currency_code.toUpperCase()}
            </span>
          </span>
          <span
            className="font-display text-4xl leading-none"
            data-testid="cart-total"
          >
            {money(cart.total ?? 0)}
          </span>
        </div>
      </section>
    </aside>
  )
}

export default CheckoutSummary
