import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { invalidateApprovalRequestsWorkflow } from "../workflows/invalidate-approval-requests"

// Every cart change emits cart.updated, so this catches changes made after
// approval through any route.
export default async function cartUpdatedInvalidateApprovals({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  await invalidateApprovalRequestsWorkflow(container).run({
    input: { cart_id: data.id },
  })
}

export const config: SubscriberConfig = {
  event: "cart.updated",
}
