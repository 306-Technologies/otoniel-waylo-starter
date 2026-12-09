import { z } from "@medusajs/framework/zod"
import type {
  CompanyPermission,
  CompanyRolePermissions,
  ConfigurableCompanyRole,
  OverLimitAction,
  SpendingPeriod,
} from "@waylo-commerce/types"

const ConfigurableCompanyRoleSchema = z.enum([
  "admin",
  "buyer",
  "viewer",
]) satisfies z.ZodType<ConfigurableCompanyRole>

const CompanyPermissionSchema = z.enum([
  "manage_company",
  "manage_employees",
  "manage_billing",
  "approve",
  "view_company_orders",
  "view_company_quotes",
  "shop",
]) satisfies z.ZodType<CompanyPermission>

const SpendingPeriodSchema = z.enum([
  "none",
  "daily",
  "weekly",
  "monthly",
  "quarterly",
  "yearly",
]) satisfies z.ZodType<SpendingPeriod>

const OverLimitActionSchema = z.enum([
  "block",
  "require_approval",
]) satisfies z.ZodType<OverLimitAction>

const TimeZoneSchema = z.string().refine(
  (zone) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: zone })
      return true
    } catch {
      return false
    }
  },
  { message: "Must be an IANA time zone" }
)

export const ApprovalThresholdsSchema = z.record(
  z.string().regex(/^[a-z]{3}$/),
  z.number().min(0)
)

const PermissionListSchema = z
  .array(CompanyPermissionSchema)
  .refine((list) => new Set(list).size === list.length, {
    message: "Permissions must not repeat",
  })

// Every configurable role must be listed. `owner` is fixed and not accepted.
const CompanyRolePermissionsSchema = z.strictObject({
  admin: PermissionListSchema,
  buyer: PermissionListSchema,
  viewer: PermissionListSchema,
}) satisfies z.ZodType<CompanyRolePermissions>

// Shape of stored overrides. Unknown keys are dropped, so a key removed from
// the catalogue never reaches callers.
export const B2BSettingsOverridesSchema = z
  .object({
    "catalog.visibility": z.enum(["public", "login_to_see_prices", "login_to_view"]),
    "catalog.mode": z.enum(["commerce", "catalog_only"]),
    "company.signup_requires_approval": z.boolean(),
    "company.default_role": ConfigurableCompanyRoleSchema,
    "company.role_permissions": CompanyRolePermissionsSchema,
    "company.invite_ttl_hours": z.number().int().positive(),
    "quote.enabled": z.boolean(),
    "quote.validity_days": z.number().int().positive(),
    "spending.default_period": SpendingPeriodSchema,
    "spending.week_starts_on": z.enum(["monday", "sunday"]),
    "spending.timezone": TimeZoneSchema,
    "spending.over_limit_action": OverLimitActionSchema,
    "spending.require_limit_currency_match": z.boolean(),
    "approval.enabled": z.boolean(),
    "approval.threshold_amount": ApprovalThresholdsSchema,
    "approval.required_approvals": z.number().int().positive().max(20),
    "approval.request_ttl_hours": z.number().int().positive().max(8760),
    "approval.allow_self_approval": z.boolean(),
    "mcp.allow_writes": z.boolean(),
    "mcp.store_publishable_key": z.string().regex(/^pk_[A-Za-z0-9]+$/).nullable(),
  })
  .partial()
