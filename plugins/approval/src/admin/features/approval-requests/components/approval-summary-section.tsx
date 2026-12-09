import { NoRecords } from "@medusajs/dashboard/components"
import { getLocaleAmount } from "@medusajs/dashboard/lib"
import { Container, Heading } from "@medusajs/ui"
import {
  OrderCost,
  OrderCostGroup,
  OrderLineItem,
} from "@waylo-commerce/admin-ui/components/order-summary"
import type { ApprovalRequest } from "../types"

export const ApprovalSummarySection = ({
  request,
}: {
  request: ApprovalRequest
}) => {
  const currency = request.currency_code
  const totals = request.cart_totals
  const money = (amount: number) => getLocaleAmount(amount, currency)

  return (
    <Container className="divide-y divide-dashed p-0">
      <div className="px-6 py-4">
        <Heading level="h2">Summary</Heading>
      </div>
      {!totals || !request.items.length ? (
        <NoRecords
          title="No items"
          message="There are no items to display."
        />
      ) : (
        <>
          <div>
            {request.items.map((item) => (
              <OrderLineItem key={item.id} item={item} currencyCode={currency} />
            ))}
          </div>
          <OrderCostGroup>
            <OrderCost
              label="Item subtotal"
              value={money(totals.item_subtotal)}
            />
            <OrderCost
              label="Shipping subtotal"
              value={money(totals.shipping_subtotal)}
            />
            <OrderCost label="Discount total" value={money(totals.discount_total)} />
            <OrderCost label="Tax total" value={money(totals.tax_total)} />
            <OrderCost emphasis label="Cart total" value={money(totals.total)} />
          </OrderCostGroup>
        </>
      )}
      <OrderCostGroup>
        <OrderCost
          emphasis
          label="Total when requested"
          value={money(request.cart_total)}
        />
      </OrderCostGroup>
    </Container>
  )
}
