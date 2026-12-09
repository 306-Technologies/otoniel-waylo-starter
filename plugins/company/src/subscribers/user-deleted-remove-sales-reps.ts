import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { removeUserSalesRepsWorkflow } from "../workflows/remove-user-sales-reps"

export default async function userDeletedRemoveSalesReps({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  await removeUserSalesRepsWorkflow(container).run({
    input: { user_id: data.id },
  })
}

export const config: SubscriberConfig = {
  event: "user.deleted",
}
