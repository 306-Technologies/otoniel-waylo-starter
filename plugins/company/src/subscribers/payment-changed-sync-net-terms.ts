import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { syncNetTermsSettlementWorkflow } from "../workflows/sync-net-terms-settlement"

type PaymentRow = {
  payment_collection?: { order?: { id: string } | null } | null
}

// A capture can pay an invoice off; a refund can leave it owing again.
export default async function syncPaymentNetTerms({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "payment",
    fields: ["id", "payment_collection.order.id"],
    filters: { id: event.data.id },
  })
  const [payment]: (PaymentRow | undefined)[] = data
  const orderId = payment?.payment_collection?.order?.id
  if (!orderId) {
    return
  }
  await syncNetTermsSettlementWorkflow(container).run({
    input: { order_ids: [orderId] },
  })
}

export const config: SubscriberConfig = {
  event: ["payment.captured", "payment.refunded"],
}
