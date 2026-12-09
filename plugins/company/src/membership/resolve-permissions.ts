import type {
  CompanyPermission,
  CompanyRole,
  CompanyRolePermissions,
  CompanySettingsOverride,
} from "@waylo-commerce/types"

export const ALL_COMPANY_PERMISSIONS = [
  "manage_company",
  "manage_employees",
  "manage_billing",
  "approve",
  "view_company_orders",
  "view_company_quotes",
  "shop",
] as const satisfies readonly CompanyPermission[]

// Fails to compile if the spec adds a permission that isn't listed above.
type MissingPermission = Exclude<
  CompanyPermission,
  (typeof ALL_COMPANY_PERMISSIONS)[number]
>
const allPermissionsListed: [MissingPermission] extends [never] ? true : never =
  true
void allPermissionsListed

// Owners always have every permission, so no setting can lock a company out.
// Other roles use the tenant map, with the company override replacing the
// list for each role it names.
export function resolveCompanyPermissions(
  role: CompanyRole,
  tenantPermissions: CompanyRolePermissions,
  override: CompanySettingsOverride | null,
): CompanyPermission[] {
  if (role === "owner") {
    return [...ALL_COMPANY_PERMISSIONS]
  }

  const overridden = override?.["company.role_permissions"]?.[role]

  return [...(overridden ?? tenantPermissions[role])]
}
