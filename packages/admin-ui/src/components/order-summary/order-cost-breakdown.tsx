import { TriangleDownMini } from "@medusajs/icons"
import { clx, Text } from "@medusajs/ui"
import { DisplayId } from "@medusajs/dashboard/components"
import type { BigNumberValue } from "@medusajs/types"
import { getLocaleAmount } from "@medusajs/dashboard/lib"
import { type ReactNode, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

type TaxLine = { code: string; rate: number; subtotal?: number | null }
type Adjustment = { code?: string | null }

/**
 * The order fields the breakdowns read. AdminOrder and AdminOrderPreview both
 * fit. The currency is a separate prop: Medusa's order preview leaves out
 * `currency_code`.
 */
export type OrderTotalsData = {
  item_subtotal: number
  shipping_subtotal: number
  original_tax_total: number
  original_total: number
  discount_total: number
  item_discount_total: number
  shipping_discount_total: number
  credit_line_total?: number | null
  total: number
  items: { tax_lines?: TaxLine[] | null; adjustments?: Adjustment[] | null }[]
  shipping_methods: {
    id: string
    name: string
    subtotal: number
    created_at?: string | Date | null
    tax_lines?: TaxLine[] | null
    adjustments?: Adjustment[] | null
  }[]
  credit_lines?:
    { id: string; reference?: string | null; amount: BigNumberValue }[] | null
}

const percentFormatter = new Intl.NumberFormat([], {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
})

const Toggle = ({
  label,
  open,
  onToggle,
}: {
  label: string
  open: boolean
  onToggle?: () => void
}) => (
  <div
    onClick={onToggle}
    className={clx("flex items-center gap-1", { "cursor-pointer": onToggle })}
  >
    <span className="select-none">{label}</span>
    {onToggle && (
      <TriangleDownMini style={{ transform: `rotate(${open ? 0 : -90}deg)` }} />
    )}
  </div>
)

const DashedLine = ({
  label,
  amount,
  currencyCode,
}: {
  label: ReactNode
  amount: number
  currencyCode: string
}) => (
  <div className="flex items-center justify-between gap-x-2">
    <div className="txt-small flex gap-1">{label}</div>
    <div className="relative flex-1">
      <div className="absolute h-[1px] w-full border-b border-dashed" />
    </div>
    <span className="txt-small text-ui-fg-muted">
      {getLocaleAmount(amount, currencyCode)}
    </span>
  </div>
)

/** Copied from Medusa's order summary `Cost` row: label, optional secondary value, value. */
export const OrderCost = ({
  label,
  value,
  secondaryValue,
  emphasis = false,
}: {
  label: ReactNode
  value: ReactNode
  secondaryValue?: ReactNode
  /** Base colour and plus weight, for the total that closes a block. */
  emphasis?: boolean
}) => (
  <div
    className={clx("grid grid-cols-3 items-center", {
      "text-ui-fg-base": emphasis,
    })}
  >
    <Text size="small" leading="compact" weight={emphasis ? "plus" : "regular"}>
      {label}
    </Text>
    <div className="text-right">
      <Text size="small" leading="compact">
        {secondaryValue}
      </Text>
    </div>
    <div className="text-right">
      <Text
        size="small"
        leading="compact"
        weight={emphasis ? "plus" : "regular"}
      >
        {value}
      </Text>
    </div>
  </div>
)

/** A block of cost rows, laid out like the order summary's dashed sections. */
export const OrderCostGroup = ({ children }: { children: ReactNode }) => (
  <div className="text-ui-fg-subtle flex flex-col gap-y-2 px-6 py-4">
    {children}
  </div>
)

// Copied from Medusa's order summary `CostBreakdown`: item subtotal,
// shipping (expandable per method), tax (expandable per tax code) and total.
export const OrderCostBreakdown = ({
  order,
  currencyCode: currency,
  totalLabel,
}: {
  order: OrderTotalsData
  currencyCode: string
  totalLabel?: string
}) => {
  const { t } = useTranslation()
  const [isTaxOpen, setIsTaxOpen] = useState(false)
  const [isShippingOpen, setIsShippingOpen] = useState(false)

  const taxCodes = useMemo(() => {
    const taxCodeMap: Record<string, { total: number; rate: number }> = {}
    const lines = [
      ...(order.items ?? []).flatMap((item) => item.tax_lines ?? []),
      ...(order.shipping_methods ?? []).flatMap(
        (method) => method.tax_lines ?? [],
      ),
    ]

    for (const line of lines) {
      taxCodeMap[line.code] = {
        total: (taxCodeMap[line.code]?.total ?? 0) + (line.subtotal ?? 0),
        rate: line.rate,
      }
    }

    return taxCodeMap
  }, [order])

  const hasTaxes = Object.keys(taxCodes).length > 0
  const shippingMethods = [...(order.shipping_methods ?? [])].sort((a, b) =>
    String(a.created_at ?? "").localeCompare(String(b.created_at ?? "")),
  )
  const hasShipping = shippingMethods.length > 0

  return (
    <OrderCostGroup>
      <OrderCost
        label={t("orders.summary.itemSubtotal")}
        value={getLocaleAmount(order.item_subtotal, currency)}
      />
      <OrderCost
        label={
          <Toggle
            label={t("orders.summary.shippingSubtotal")}
            open={isShippingOpen}
            onToggle={
              hasShipping ? () => setIsShippingOpen((open) => !open) : undefined
            }
          />
        }
        value={getLocaleAmount(order.shipping_subtotal, currency)}
      />
      {isShippingOpen && (
        <div className="flex flex-col gap-1 pl-5">
          {shippingMethods.map((method) => (
            <DashedLine
              key={method.id}
              label={method.name}
              amount={method.subtotal}
              currencyCode={currency}
            />
          ))}
        </div>
      )}
      <OrderCost
        label={
          <Toggle
            label={t("orders.summary.taxTotal")}
            open={isTaxOpen}
            onToggle={
              hasTaxes ? () => setIsTaxOpen((open) => !open) : undefined
            }
          />
        }
        value={getLocaleAmount(order.original_tax_total, currency)}
      />
      {isTaxOpen && (
        <div className="flex flex-col gap-1 pl-5">
          {Object.entries(taxCodes).map(([code, { total, rate }]) => (
            <DashedLine
              key={code}
              label={
                <>
                  <span>{code}</span>
                  <span>({percentFormatter.format(rate / 100)})</span>
                </>
              }
              amount={total}
              currencyCode={currency}
            />
          ))}
        </div>
      )}
      <OrderCost
        emphasis
        label={totalLabel ?? t("fields.total")}
        value={getLocaleAmount(order.original_total, currency)}
      />
    </OrderCostGroup>
  )
}

const uniqueCodes = (adjustments: (Adjustment[] | null | undefined)[]) =>
  Array.from(
    new Set(
      adjustments
        .flatMap((list) => list ?? [])
        .map((adjustment) => adjustment.code)
        .filter((code): code is string => Boolean(code)),
    ),
  ).sort()

// Copied from Medusa's order summary `DiscountAndTotalBreakdown`: discount
// total (expandable by item and shipping codes), credit lines, and the total
// after discount. The loyalty plugin's gift card label is left out.
export const OrderDiscountBreakdown = ({
  order,
  currencyCode: currency,
}: {
  order: OrderTotalsData
  currencyCode: string
}) => {
  const { t } = useTranslation()
  const [isDiscountOpen, setIsDiscountOpen] = useState(false)
  const [isCreditLinesOpen, setIsCreditLinesOpen] = useState(false)
  const creditLines = order.credit_lines ?? []

  const discounts = useMemo(() => {
    const list: {
      type: "item" | "shipping"
      total: number
      codes: string[]
    }[] = []

    if (order.item_discount_total) {
      list.push({
        type: "item",
        total: order.item_discount_total,
        codes: uniqueCodes((order.items ?? []).map((item) => item.adjustments)),
      })
    }
    if (order.shipping_discount_total) {
      list.push({
        type: "shipping",
        total: order.shipping_discount_total,
        codes: uniqueCodes(
          (order.shipping_methods ?? []).map((method) => method.adjustments),
        ),
      })
    }

    return list
  }, [order])

  return (
    <OrderCostGroup>
      <OrderCost
        label={
          <Toggle
            label={t("orders.summary.discountTotal")}
            open={isDiscountOpen}
            onToggle={
              discounts.length > 0
                ? () => setIsDiscountOpen((open) => !open)
                : undefined
            }
          />
        }
        value={getLocaleAmount(order.discount_total, currency)}
      />
      {isDiscountOpen && (
        <div className="flex flex-col gap-1 pl-5">
          {discounts.map(({ type, total, codes }) => (
            <DashedLine
              key={type}
              label={
                <>
                  <span>{t(`fields.${type}`)}</span>
                  <span>({codes.join(", ")})</span>
                </>
              }
              amount={total}
              currencyCode={currency}
            />
          ))}
        </div>
      )}
      {creditLines.length > 0 && (
        <>
          <OrderCost
            label={
              <Toggle
                label={t("orders.creditLines.title")}
                open={isCreditLinesOpen}
                onToggle={() => setIsCreditLinesOpen((open) => !open)}
              />
            }
            value={getLocaleAmount(order.credit_line_total ?? 0, currency)}
          />
          {isCreditLinesOpen && (
            <div className="flex flex-col gap-1 pl-5">
              {creditLines.map((line) => (
                <DashedLine
                  key={line.id}
                  label={
                    <>
                      <DisplayId id={line.id} />
                      <span className="capitalize">
                        ({line.reference?.replace(/[_-]/g, " ")})
                      </span>
                    </>
                  }
                  amount={Number(line.amount)}
                  currencyCode={currency}
                />
              ))}
            </div>
          )}
        </>
      )}
      <OrderCost
        emphasis
        label={t("orders.summary.totalAfterDiscount")}
        value={getLocaleAmount(order.total, currency)}
      />
    </OrderCostGroup>
  )
}
