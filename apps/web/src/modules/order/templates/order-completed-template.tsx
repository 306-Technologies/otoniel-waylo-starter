import { Button } from "@waylo-commerce/ui/components/button"
import { formatDateAndTime } from "@waylo-commerce/utils"
import AddressCard from "@/modules/account/components/order-detail/address-card"
import OrderItems from "@/modules/account/components/order-detail/order-items"
import OrderProgress from "@/modules/account/components/order-detail/order-progress"
import OrderSummary from "@/modules/account/components/order-detail/order-summary"
import OrderStatusBadge from "@/modules/account/components/order-status-badge"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import type { B2BOrder } from "@/types/global"
import { CheckIcon, FileTextIcon, TruckIcon } from "lucide-react"

/**
 * The page after checkout. Figma has no frame for it, so it follows "Account page · Workshop ·
 * Order detail": a header card, progress and items on the left, summary and addresses on the right.
 */
export default function OrderCompletedTemplate({ order }: { order: B2BOrder }) {
  const poNumber = order.metadata?.po_number

  return (
    <div
      className="content-container flex flex-col gap-4 py-6"
      data-testid="order-complete-container"
    >
      <header className="flex flex-wrap items-end gap-4 rounded-3xl bg-card px-6 pb-6 pt-8 text-card-foreground small:px-8">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <span className="flex items-center gap-2 text-ui font-medium text-success">
            <span className="flex size-5 items-center justify-center rounded-full bg-success text-background">
              <CheckIcon aria-hidden size={12} />
            </span>
            Thank you, your order was placed
          </span>
          <div className="flex flex-wrap items-center gap-3.5">
            <h1 className="font-display text-4xl leading-none small:text-6xl">
              Order #{order.display_id}
            </h1>
            <OrderStatusBadge order={order} />
          </div>
          <p className="text-muted-foreground">
            Placed {formatDateAndTime(order.created_at ?? new Date())}
            {typeof poNumber === "string" && poNumber && ` · ${poNumber}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="secondary" size="large">
            <LocalizedClientLink href="/store">
              Continue shopping
            </LocalizedClientLink>
          </Button>
          <Button asChild size="large">
            <LocalizedClientLink
              href={`/account/orders/details/${order.id}`}
              data-testid="view-order-link"
            >
              View order
            </LocalizedClientLink>
          </Button>
        </div>
      </header>

      <div className="grid items-start gap-4 small:grid-cols-cart">
        <div className="flex min-w-0 flex-col gap-4">
          <OrderProgress order={order} />
          <OrderItems order={order} />
        </div>
        <div className="flex flex-col gap-4">
          <OrderSummary order={order} />
          {order.shipping_address && (
            <AddressCard
              title="Delivery address"
              Icon={TruckIcon}
              address={order.shipping_address}
              testId="shipping-address"
            />
          )}
          {order.billing_address && (
            <AddressCard
              title="Billing address"
              Icon={FileTextIcon}
              address={order.billing_address}
              testId="billing-address"
            />
          )}
        </div>
      </div>
    </div>
  )
}
