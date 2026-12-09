import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { OrderInvoiceSection } from "../features/order-invoice/components/order-invoice-section"

const OrderInvoiceWidget = ({ data }: DetailWidgetProps<AdminOrder>) => <OrderInvoiceSection orderId={data.id} />

export const config = defineWidgetConfig({
  zone: "order.details.side.after",
})

export default OrderInvoiceWidget
