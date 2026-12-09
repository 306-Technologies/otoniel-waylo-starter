import { z } from "@medusajs/framework/zod"
import type { CompanySettingsOverride } from "@waylo-commerce/types"

const PermissionList = z
  .array(
    z.enum([
      "manage_company",
      "manage_employees",
      "manage_billing",
      "approve",
      "view_company_orders",
      "view_company_quotes",
      "shop",
    ])
  )
  .refine((list) => new Set(list).size === list.length, {
    message: "Permissions must not repeat",
  })

// Only the overridable keys. `owner` has fixed permissions, so it is rejected.
export const CompanySettingsOverrideSchema = z.strictObject({
  "company.default_role": z.enum(["admin", "buyer", "viewer"]).optional(),
  "company.role_permissions": z
    .strictObject({
      admin: PermissionList.optional(),
      buyer: PermissionList.optional(),
      viewer: PermissionList.optional(),
    })
    .optional(),
  "quote.validity_days": z.number().int().positive().optional(),
  "spending.default_period": z
    .enum(["none", "daily", "weekly", "monthly", "quarterly", "yearly"])
    .optional(),
  "spending.over_limit_action": z
    .enum(["block", "require_approval"])
    .optional(),
  "spending.require_limit_currency_match": z.boolean().optional(),
  "approval.enabled": z.boolean().optional(),
  "approval.threshold_amount": z
    .record(z.string().regex(/^[a-z]{3}$/), z.number().min(0))
    .optional(),
  "approval.required_approvals": z.number().int().positive().max(20).optional(),
  "approval.request_ttl_hours": z.number().int().positive().max(8760).optional(),
  "approval.allow_self_approval": z.boolean().optional(),
}) satisfies z.ZodType<CompanySettingsOverride>
