import { ReceiptPercent } from "@medusajs/icons"
import { Copy, Text, Tooltip } from "@medusajs/ui"
import { getLocaleAmount } from "@medusajs/dashboard/lib"
import { Thumbnail } from "@medusajs/dashboard/components"
import type { ReactNode } from "react"

export type OrderLineItemData = {
  id: string
  title: string
  thumbnail?: string | null
  variant_sku?: string | null
  variant_title?: string | null
  unit_price: number
  quantity: number
  subtotal?: number | null
  adjustments?: { code?: string | null }[] | null
}

export type OrderLineItemProps = {
  item: OrderLineItemData
  currencyCode: string
  /** Shown struck through under the unit price, for example a price before a quote edit. */
  originalUnitPrice?: number
  /** Sits beside the quantity, where Medusa's order page shows the allocation badge. */
  status?: ReactNode
  /** Replaces the variant title under the SKU. */
  subtitle?: ReactNode
}

// Copied from the `Item` row of Medusa's order summary section
// (@medusajs/dashboard routes/orders/order-detail), without returns, claims,
// exchanges and inventory kits, so other order-like screens match it.
export const OrderLineItem = ({
  item,
  currencyCode,
  originalUnitPrice,
  status,
  subtitle,
}: OrderLineItemProps) => {
  const appliedPromoCodes = (item.adjustments ?? [])
    .map((adjustment) => adjustment.code)
    .filter((code): code is string => Boolean(code))

  return (
    <div className="text-ui-fg-subtle grid grid-cols-2 items-center gap-x-4 px-6 py-4">
      <div className="flex justify-between gap-x-2">
        <div className="group flex items-start gap-x-4">
          <Thumbnail src={item.thumbnail} />
          <div>
            <Text size="small" leading="compact" className="text-ui-fg-base">
              {item.title}
            </Text>
            {item.variant_sku && (
              <div className="flex items-center gap-x-1">
                <Text size="small">{item.variant_sku}</Text>
                <Copy
                  content={item.variant_sku}
                  className="text-ui-fg-muted hidden group-hover:block"
                />
              </div>
            )}
            {subtitle ??
              (item.variant_title && (
                <Text size="small">{item.variant_title}</Text>
              ))}
          </div>
        </div>
        {appliedPromoCodes.length > 0 && (
          <Tooltip
            content={
              <span className="text-pretty">
                {appliedPromoCodes.map((code) => (
                  <div key={code}>{code}</div>
                ))}
              </span>
            }
          >
            <ReceiptPercent className="text-ui-fg-subtle flex-shrink self-center" />
          </Tooltip>
        )}
      </div>

      <div className="grid grid-cols-3 items-center gap-x-4">
        <div className="flex flex-col items-end">
          <Text size="small">
            {getLocaleAmount(item.unit_price, currencyCode)}
          </Text>
          {originalUnitPrice !== undefined &&
            originalUnitPrice !== item.unit_price && (
              <Text size="xsmall" className="text-ui-fg-muted line-through">
                {getLocaleAmount(originalUnitPrice, currencyCode)}
              </Text>
            )}
        </div>

        <div className="flex items-center gap-x-2">
          <div className="w-fit min-w-[27px]">
            <Text size="small">
              <span className="tabular-nums">{item.quantity}</span>x
            </Text>
          </div>
          {status && <div className="overflow-visible">{status}</div>}
        </div>

        <div className="flex items-center justify-end">
          <Text size="small" className="pt-[1px]">
            {getLocaleAmount(item.subtotal ?? 0, currencyCode)}
          </Text>
        </div>
      </div>
    </div>
  )
}
