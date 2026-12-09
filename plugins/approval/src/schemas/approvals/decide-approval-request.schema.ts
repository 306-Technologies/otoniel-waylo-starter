import { z } from "@medusajs/framework/zod"
import type { StoreApiComponents } from "@waylo-commerce/types"

export const DecideApprovalRequestSchema = z.strictObject({
  decision: z.enum(["approved", "rejected"]),
  note: z.string().max(1000).optional(),
}) satisfies z.ZodType<StoreApiComponents["schemas"]["DecideApprovalRequest"]>

export type DecideApprovalRequest = z.infer<typeof DecideApprovalRequestSchema>
