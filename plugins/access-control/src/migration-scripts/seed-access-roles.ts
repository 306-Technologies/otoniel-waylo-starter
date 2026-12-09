import type { ExecArgs } from "@medusajs/framework/types"
import { seedAccessRolesWorkflow } from "../workflows/seed-access-roles"

export default async function seedAccessRoles({ container }: ExecArgs) {
  await seedAccessRolesWorkflow(container).run({ input: {} })
}
