import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import type { Logger } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { issueOrderInvoiceWorkflow } from "../workflows/issue-order-invoice"

// Idempotent: an order that already has an invoice is skipped, so event retries are safe.
// Errors propagate so the event bus retries; staff can also generate it from the order page.
export default async function issueInvoiceForPlacedOrder({ event, container }: SubscriberArgs<{ id: string }>) {
  try {
    await issueOrderInvoiceWorkflow(container).run({
      input: { order_id: event.data.id, mode: "issue" },
    })
  } catch (error) {
    container
      .resolve<Logger>(ContainerRegistrationKeys.LOGGER)
      .error(`[invoices:order-placed] Couldn't issue the invoice of order ${event.data.id}`, error instanceof Error ? error : undefined)
    throw error
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
