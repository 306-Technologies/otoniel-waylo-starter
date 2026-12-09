import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"

export const AdminCreateSalesRepAssignmentSchema = z.strictObject({
  user_id: z.string().min(1),
}) satisfies z.ZodType<
  AdminApiComponents["schemas"]["AdminCreateSalesRepAssignment"]
>

export type AdminCreateSalesRepAssignment = z.infer<
  typeof AdminCreateSalesRepAssignmentSchema
>
