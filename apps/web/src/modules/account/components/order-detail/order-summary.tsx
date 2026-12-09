import { paymentInfoMap } from "@/lib/constants"
import { convertToLocale } from "@/lib/util/money"
import type { HttpTypes } from "@medusajs/types"
import { CheckIcon } from "lucide-react"
import type { ReactNode } from "react"

const PAYMENT_STATUS: Record<string, string> = {
  not_paid: "Not paid",
  awaiting: "Awaiting payment",
  authorized: "Authorized",
  partially_authorized: "Partly authorized",
  captured: "Paid",
  partially_captured: "Partly paid",
  partially_refunded: "Partly refunded",
  refunded: "Refunded",
  canceled: "Canceled",
  requires_action: "Needs action",
}

const Row = ({
  label,
  children,
}: {
  label: ReactNode
  children: ReactNode
}) => (
  <div className="flex items-center justify-between gap-4 text-ui">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium">{children}</span>
  </div>
)

/** Totals, payment and where the confirmation went (Figma "Card/Order summary"). */
const OrderSummary = ({ order }: { order: HttpTypes.StoreOrder }) => {
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: order.currency_code })
  const units = (order.items ?? []).reduce(
    (sum, item) => sum + item.quantity,
    0
  )
  const shipping = order.shipping_methods?.[0]?.name
  const provider = order.payment_collections?.[0]?.payments?.[0]?.provider_id

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-card p-5 text-card-foreground">
      <h2 className="text-lg font-semibold">Order summary</h2>
      <Row label={`Subtotal · ${units} ${units === 1 ? "unit" : "units"}`}>
        {money(order.item_subtotal)}
      </Row>
      {order.discount_total > 0 && (
        <Row label="Discount">− {money(order.discount_total)}</Row>
      )}
      <Row label={shipping ? `Shipping · ${shipping}` : "Shipping"}>
        {money(order.shipping_total)}
      </Row>
      <Row label="Taxes">{money(order.tax_total)}</Row>
      <hr className="border-border" />
      <div className="flex items-end justify-between gap-4">
        <span className="flex flex-col">
          <span className="text-base font-semibold">Total</span>
          <span className="text-xs text-muted-foreground">
            incl. taxes · {order.currency_code.toUpperCase()}
          </span>
        </span>
        <span
          className="font-display text-4xl leading-none"
          data-testid="order-total"
        >
          {money(order.total)}
        </span>
      </div>
      <div className="flex flex-col gap-2 rounded-xl bg-muted px-3.5 py-3">
        {provider && (
          <Row label="Payment">
            {paymentInfoMap[provider]?.title ?? "Other"}
          </Row>
        )}
        <Row label="Status">
          {PAYMENT_STATUS[order.payment_status] ?? order.payment_status}
        </Row>
      </div>
      {order.email && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <CheckIcon aria-hidden size={14} className="shrink-0 text-success" />
          <span className="min-w-0 truncate">
            Confirmation sent to {order.email}
          </span>
        </p>
      )}
    </section>
  )
}

export default OrderSummary
