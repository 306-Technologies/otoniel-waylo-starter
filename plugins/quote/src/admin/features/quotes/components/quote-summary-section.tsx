import { ActionMenu } from "@medusajs/dashboard/components"
import { getLocaleAmount } from "@medusajs/dashboard/lib"
import { PencilSquare } from "@medusajs/icons"
import { Container, Heading, StatusBadge, Text } from "@medusajs/ui"
import {
  OrderCost,
  OrderCostBreakdown,
  OrderCostGroup,
  OrderDiscountBreakdown,
  OrderLineItem,
} from "@waylo-commerce/admin-ui/components/order-summary"
import { useMemo } from "react"
import { itemChanges } from "../item-changes"
import { canEditQuote } from "../quote-status"
import type { AdminQuote, QuotePreview, QuotePreviewItem } from "../types"

const percentFormatter = new Intl.NumberFormat([], {
  style: "percent",
  maximumFractionDigits: 1,
})

const ItemChangeBadge = ({ item }: { item: QuotePreviewItem }) => {
  const { isAdded, isRemoved, isUpdated } = itemChanges(item)

  if (isAdded) {
    return <StatusBadge color="blue">New</StatusBadge>
  }
  if (isRemoved) {
    return <StatusBadge color="red">Removed</StatusBadge>
  }
  if (isUpdated) {
    return <StatusBadge color="orange">Modified</StatusBadge>
  }

  return null
}

export const QuoteSummarySection = ({
  quote,
  preview,
}: {
  quote: AdminQuote
  preview?: QuotePreview
}) => {
  const order = quote.draft_order
  const currency = order.currency_code
  const editable = canEditQuote(quote.status)
  const originalPrices = useMemo(
    () => new Map(order.items.map((item) => [item.id, item.unit_price])),
    [order]
  )

  const saving = preview ? order.total - preview.total : 0

  return (
    <Container className="divide-y divide-dashed p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Summary</Heading>
        {editable && (
          <ActionMenu
            groups={[
              {
                actions: [
                  { icon: <PencilSquare />, label: "Edit items", to: "manage" },
                ],
              },
            ]}
          />
        )}
      </div>
      {preview ? (
        <>
          <div>
            {preview.items.map((item) => (
              <OrderLineItem
                key={item.id}
                item={item}
                currencyCode={currency}
                originalUnitPrice={originalPrices.get(item.id)}
                status={<ItemChangeBadge item={item} />}
              />
            ))}
          </div>
          <OrderCostBreakdown
            order={preview}
            currencyCode={currency}
            totalLabel="Quote total"
          />
          <OrderDiscountBreakdown order={preview} currencyCode={currency} />
          <OrderCostGroup>
            <OrderCost
              label="Original total"
              value={getLocaleAmount(order.total, currency)}
            />
            <OrderCost
              emphasis
              label={editable ? "Quoted total (not sent yet)" : "Quoted total"}
              value={getLocaleAmount(preview.total, currency)}
              secondaryValue={
                saving > 0 && order.total > 0 ? (
                  <span className="text-ui-tag-green-text">
                    −{getLocaleAmount(saving, currency)} (
                    {percentFormatter.format(saving / order.total)})
                  </span>
                ) : undefined
              }
            />
          </OrderCostGroup>
        </>
      ) : (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Loading…
          </Text>
        </div>
      )}
    </Container>
  )
}
