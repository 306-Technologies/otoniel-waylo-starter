import { z } from "@medusajs/framework/zod"
import { createFindParams } from "@medusajs/medusa/api/utils/validators"

const CompanyStatusSchema = z.enum(["pending", "active", "suspended"])

export const AdminListCompaniesQuerySchema = createFindParams({
  limit: 20,
  order: "-created_at",
}).extend({
  q: z.string().trim().min(1).optional(),
  // `?status=active&status=pending` arrives as an array, a single one as a string.
  status: z
    .union([CompanyStatusSchema, z.array(CompanyStatusSchema)])
    .transform((value) => (Array.isArray(value) ? value : [value]))
    .optional(),
})

export type AdminListCompaniesQuery = z.infer<
  typeof AdminListCompaniesQuerySchema
>
