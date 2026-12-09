import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { seedAccessRolesWorkflow } from "../workflows/seed-access-roles"

// Makes the first admin user of a fresh install a Super Admin. Later users
// get no role, so they fall back to Viewer until a Super Admin assigns one.
export default async function userCreatedAssignAccessRole({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  await seedAccessRolesWorkflow(container).run({
    input: { user_ids: [data.id] },
  })
}

export const config: SubscriberConfig = {
  event: "user.created",
}
