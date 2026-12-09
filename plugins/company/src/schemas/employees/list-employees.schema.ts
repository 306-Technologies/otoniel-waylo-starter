import { z } from "@medusajs/framework/zod"
import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { CompanyRoleSchema, EmployeeStatusSchema } from "./role.schema"

// `?status=a&status=b` arrives as an array, a single value as a string.
const oneOrMany = <T extends z.ZodTypeAny>(schema: T) =>
  z
    .union([schema, z.array(schema)])
    .transform((value): z.infer<T>[] => (Array.isArray(value) ? value : [value]))
    .optional()

export const ListEmployeesQuerySchema = createFindParams({
  limit: 20,
  order: "created_at",
}).extend({
  // Removed employees are left out unless asked for.
  status: oneOrMany(EmployeeStatusSchema),
  role: oneOrMany(CompanyRoleSchema),
})

export type ListEmployeesQuery = z.infer<typeof ListEmployeesQuerySchema>
