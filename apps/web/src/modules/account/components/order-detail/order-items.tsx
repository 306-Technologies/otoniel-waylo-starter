import { convertToLocale } from "@/lib/util/money"
import type { HttpTypes } from "@medusajs/types"
import { cn } from "@waylo-commerce/ui/lib/utils"

const TH = "py-2 pl-4 font-medium first:pl-0"
const TD = "py-3 pl-4 first:pl-0"

/** The order's lines: product, SKU, unit price, quantity and line total (Figma "Card/Items"). */
const OrderItems = ({ order }: { order: HttpTypes.StoreOrder }) => {
  const items = order.items ?? []
  const units = items.reduce((sum, item) => sum + item.quantity, 0)
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: order.currency_code })

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-card px-5 pb-2 pt-5 text-card-foreground">
      <h2 className="flex items-baseline gap-2 text-lg font-semibold">
        Items
        <span className="font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
          {items.length} {items.length === 1 ? "line" : "lines"} · {units}{" "}
          {units === 1 ? "unit" : "units"}
        </span>
      </h2>
      <div className="-mx-1 overflow-x-auto px-1">
        <table className="w-full min-w-[40rem] text-ui">
          <thead>
            <tr className="border-b border-border text-left font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
              <th className={TH}>Product</th>
              <th className={cn(TH, "w-36")}>SKU</th>
              <th className={cn(TH, "w-24 text-right")}>Unit</th>
              <th className={cn(TH, "w-16 text-right")}>Qty</th>
              <th className={cn(TH, "w-28 text-right")}>Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr
                key={item.id}
                className="border-b border-border last:border-0"
                data-testid="product-row"
              >
                <td className={TD}>
                  <span className="flex items-center gap-3">
                    <span className="size-11 shrink-0 overflow-hidden rounded-xl bg-muted">
                      {item.thumbnail && (
                        <img
                          src={item.thumbnail}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span
                        className="truncate text-sm font-medium"
                        data-testid="product-name"
                      >
                        {item.product_title ?? item.title}
                      </span>
                      {item.variant_title && (
                        <span className="truncate text-xs text-muted-foreground">
                          {item.variant_title}
                        </span>
                      )}
                    </span>
                  </span>
                </td>
                <td className={cn(TD, "font-mono text-muted-foreground")}>
                  {item.variant_sku ?? "—"}
                </td>
                <td className={cn(TD, "whitespace-nowrap text-right")}>
                  {money(item.unit_price)}
                </td>
                <td
                  className={cn(TD, "text-right font-mono font-medium")}
                  data-testid="product-quantity"
                >
                  {item.quantity}
                </td>
                <td
                  className={cn(
                    TD,
                    "whitespace-nowrap text-right font-semibold"
                  )}
                >
                  {money(item.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default OrderItems
