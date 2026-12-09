import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { deleteUserAccessRolesWorkflow } from "../workflows/delete-user-access-roles"

export default async function userDeletedRemoveAccessRoles({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  await deleteUserAccessRolesWorkflow(container).run({
    input: { user_id: data.id },
  })
}

export const config: SubscriberConfig = {
  event: "user.deleted",
}
