import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { CompanyRoleSchema } from "./role.schema"

export const UpdateEmployeeSchema = z.strictObject({
  role: CompanyRoleSchema,
}) satisfies z.ZodType<AdminApiComponents["schemas"]["UpdateEmployee"]>

export type UpdateEmployee = z.infer<typeof UpdateEmployeeSchema>
