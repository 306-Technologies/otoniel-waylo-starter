import { z } from "@medusajs/framework/zod"

export const CompanyRoleSchema = z.enum(["owner", "admin", "buyer", "viewer"])
export const EmployeeStatusSchema = z.enum(["invited", "active", "removed"])
