import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { CompanyRoleSchema } from "./role.schema"

export const AdminCreateEmployeeSchema = z.strictObject({
  customer_id: z.string().min(1),
  role: CompanyRoleSchema.optional(),
}) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminCreateEmployee"]>

export type AdminCreateEmployee = z.infer<typeof AdminCreateEmployeeSchema>
