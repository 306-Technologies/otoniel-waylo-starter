import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { z } from "@medusajs/framework/zod"
import type { ApprovalRequestStatus } from "@waylo-commerce/types"

export const ApprovalRequestStatusSchema = z.enum([
  "pending",
  "approved",
  "rejected",
  "invalidated",
  "expired",
] satisfies ApprovalRequestStatus[])

export const ListApprovalRequestsQuerySchema = createFindParams({
  limit: 20,
  offset: 0,
}).extend({
  status: z
    .union([ApprovalRequestStatusSchema, z.array(ApprovalRequestStatusSchema)])
    .optional(),
})

export type ListApprovalRequestsQuery = z.infer<
  typeof ListApprovalRequestsQuerySchema
>

export const AdminListApprovalRequestsQuerySchema =
  ListApprovalRequestsQuerySchema.extend({
    company_id: z.string().optional(),
  })

export type AdminListApprovalRequestsQuery = z.infer<
  typeof AdminListApprovalRequestsQuerySchema
>
