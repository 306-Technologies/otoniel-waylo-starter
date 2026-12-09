import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { syncNetTermsSettlementWorkflow } from "../workflows/sync-net-terms-settlement"

// Events that can change what an order still owes. Order events carry the
// order as `id` or `order_id`, depending on the event.
export default async function syncChangedOrderNetTerms({
  event,
  container,
}: SubscriberArgs<{ id?: string; order_id?: string }>) {
  const orderId = event.data.order_id ?? event.data.id
  if (!orderId) {
    return
  }
  await syncNetTermsSettlementWorkflow(container).run({
    input: { order_ids: [orderId] },
  })
}

export const config: SubscriberConfig = {
  event: [
    "order.canceled",
    "order-edit.confirmed",
    "order.claim_created",
    "order.exchange_created",
    "order.return_received",
  ],
}
