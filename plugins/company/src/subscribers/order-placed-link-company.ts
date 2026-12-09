import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { linkOrderToCompanyWorkflow } from "../workflows/link-order-to-company"

// Links each placed order to its company. Idempotent, so event retries are
// safe. Orders this misses are picked up by jobs/reconcile-order-companies.ts.
export default async function linkPlacedOrderToCompany({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  await linkOrderToCompanyWorkflow(container).run({
    input: { order_id: event.data.id },
  })
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
