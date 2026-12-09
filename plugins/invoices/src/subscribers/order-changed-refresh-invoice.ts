import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import type { Logger } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { issueOrderInvoiceWorkflow } from "../workflows/issue-order-invoice"
import { markOrderInvoiceStaleWorkflow } from "../workflows/mark-order-invoice-stale"

type OrderChangedPayload = { id?: string; order_id?: string }

// Marks the invoice stale first, so a failed regeneration still shows staff that the PDF
// is out of date. Best-effort: an order change never fails on its invoice.
export default async function refreshInvoiceForChangedOrder({ event, container }: SubscriberArgs<OrderChangedPayload>) {
  const orderId = event.data.order_id ?? event.data.id
  if (!orderId) {
    return
  }
  const logger = container.resolve<Logger>(ContainerRegistrationKeys.LOGGER)
  try {
    await markOrderInvoiceStaleWorkflow(container).run({ input: { order_id: orderId } })
    await issueOrderInvoiceWorkflow(container).run({ input: { order_id: orderId, mode: "refresh" } })
  } catch (error) {
    logger.error(
      `[invoices:order-changed] Couldn't regenerate the invoice of order ${orderId} after ${event.name}`,
      error instanceof Error ? error : undefined
    )
  }
}

export const config: SubscriberConfig = {
  event: [
    "order.updated",
    "order-edit.confirmed",
    "order.return_received",
    "order.claim_created",
    "order.exchange_created",
  ],
}
