import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"

export const AdminCreateCompanyDraftOrderSchema = z.strictObject({
  customer_id: z.string().min(1),
  region_id: z.string().min(1),
  sales_channel_id: z.string().min(1).optional(),
}) satisfies z.ZodType<
  AdminApiComponents["schemas"]["AdminCreateCompanyDraftOrder"]
>

export type AdminCreateCompanyDraftOrder = z.infer<
  typeof AdminCreateCompanyDraftOrderSchema
>
