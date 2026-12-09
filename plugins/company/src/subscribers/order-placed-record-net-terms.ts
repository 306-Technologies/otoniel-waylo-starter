import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { recordNetTermsOrderWorkflow } from "../workflows/record-net-terms-order"

export default async function recordPlacedNetTermsOrder({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  await recordNetTermsOrderWorkflow(container).run({
    input: { order_id: event.data.id },
  })
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
