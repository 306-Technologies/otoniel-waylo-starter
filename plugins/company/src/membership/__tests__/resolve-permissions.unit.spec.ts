import type {
  CompanyRolePermissions,
  CompanySettingsOverride,
} from "@waylo-commerce/types"
import {
  ALL_COMPANY_PERMISSIONS,
  resolveCompanyPermissions,
} from "../resolve-permissions"

const tenant: CompanyRolePermissions = {
  admin: ["manage_company", "manage_employees", "shop"],
  buyer: ["shop"],
  viewer: ["view_company_orders"],
}

describe("resolveCompanyPermissions", () => {
  it("gives owners every permission, whatever the settings say", () => {
    const empty: CompanyRolePermissions = { admin: [], buyer: [], viewer: [] }

    expect(resolveCompanyPermissions("owner", empty, null)).toEqual([
      ...ALL_COMPANY_PERMISSIONS,
    ])
  })

  it.each(["admin", "buyer", "viewer"] as const)(
    "uses the tenant list for %s",
    (role) => {
      expect(resolveCompanyPermissions(role, tenant, null)).toEqual(
        tenant[role],
      )
    },
  )

  it("replaces only the roles a company override names", () => {
    const override = {
      "company.role_permissions": {
        buyer: ["shop", "view_company_orders"],
      },
    } satisfies CompanySettingsOverride

    expect(resolveCompanyPermissions("buyer", tenant, override)).toEqual([
      "shop",
      "view_company_orders",
    ])
    expect(resolveCompanyPermissions("admin", tenant, override)).toEqual(
      tenant.admin,
    )
  })

  it("lets a company take every permission away from a role", () => {
    expect(
      resolveCompanyPermissions("buyer", tenant, {
        "company.role_permissions": { buyer: [] },
      }),
    ).toEqual([])
  })

  it("returns a copy, so callers can't change the settings", () => {
    const permissions = resolveCompanyPermissions("buyer", tenant, null)
    permissions.push("approve")

    expect(tenant.buyer).toEqual(["shop"])
  })
})
