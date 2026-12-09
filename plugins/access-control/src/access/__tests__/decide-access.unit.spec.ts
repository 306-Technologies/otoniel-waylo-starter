import {
  areaForPage,
  decideApiKeyAccess,
  areaForRoute,
  canViewPage,
  decideRouteAccess,
  normalizePath,
} from "../decide-access"

const viewer = { is_super_admin: false, granted: ["orders:view", "companies:view"] }
const editor = {
  is_super_admin: false,
  granted: ["companies:view", "companies:edit", "settings_api_keys:view"],
}
const superAdmin = { is_super_admin: true, granted: [] }

const decide = (
  access: { is_super_admin: boolean; granted: string[] },
  method: string,
  path: string
) => decideRouteAccess({ access, method, path, actorId: "user_1" })

describe("normalizePath", () => {
  it("drops the query, case, repeated and trailing slashes", () => {
    expect(normalizePath("/ADMIN//Api-Keys/?limit=5")).toBe("/admin/api-keys")
  })
})

describe("areaForRoute", () => {
  it("picks the most specific area", () => {
    expect(areaForRoute("/admin/customers/cus_1/company")?.key).toBe("companies")
    expect(areaForRoute("/admin/customers/cus_1")?.key).toBe("customers")
    expect(areaForRoute("/admin/customer-groups")?.key).toBe("customers")
    expect(areaForRoute("/admin/companies/comp_1/draft-orders")?.key).toBe(
      "draft_orders"
    )
    expect(areaForRoute("/admin/companies/comp_1/sales-reps")?.key).toBe(
      "companies"
    )
    expect(areaForRoute("/admin/sales-reps/me/companies")?.key).toBe("companies")
    expect(areaForRoute("/admin/companies/comp_1/credit")?.key).toBe(
      "company_credit"
    )
    expect(areaForRoute("/ADMIN/Companies/comp_1/Credit/")?.key).toBe(
      "company_credit"
    )
    expect(areaForPage("/companies/comp_1/credit")?.key).toBe("company_credit")
  })

  it("falls back to other", () => {
    expect(areaForRoute("/admin/something-new")?.key).toBe("other")
  })
})

describe("decideRouteAccess", () => {
  it("lets any admin read areas that don't restrict reads", () => {
    expect(decide(viewer, "GET", "/admin/products").allowed).toBe(true)
  })

  it("needs edit to create or update", () => {
    expect(decide(viewer, "POST", "/admin/companies")).toEqual({
      allowed: false,
      reason: "missing_permission",
      permission: "companies:edit",
    })
    expect(decide(editor, "POST", "/admin/companies/comp_1").allowed).toBe(true)
  })

  it("keeps net terms out of companies edit", () => {
    expect(decide(editor, "POST", "/admin/companies/comp_1/credit")).toEqual({
      allowed: false,
      reason: "missing_permission",
      permission: "company_credit:edit",
    })
    expect(decide(editor, "GET", "/admin/companies/comp_1/credit")).toEqual({
      allowed: false,
      reason: "missing_permission",
      permission: "company_credit:view",
    })
    expect(
      decide(editor, "GET", "/admin/companies/comp_1/credit/balance")
    ).toMatchObject({ allowed: false, permission: "company_credit:view" })
    expect(
      decide(
        { is_super_admin: false, granted: ["company_credit:view"] },
        "GET",
        "/admin/companies/comp_1/credit/balance"
      ).allowed
    ).toBe(true)
  })

  it("needs delete to delete", () => {
    expect(decide(editor, "DELETE", "/admin/companies/comp_1")).toEqual({
      allowed: false,
      reason: "missing_permission",
      permission: "companies:delete",
    })
  })

  it("treats unknown methods as edits", () => {
    expect(decide(viewer, "PATCH", "/admin/companies/comp_1").allowed).toBe(false)
  })

  it("needs view to read restricted areas", () => {
    expect(decide(viewer, "GET", "/admin/api-keys").allowed).toBe(false)
    expect(decide(editor, "GET", "/admin/api-keys").allowed).toBe(true)
  })

  it("can't be dodged with case or slashes", () => {
    expect(decide(viewer, "GET", "/admin/API-KEYS/").allowed).toBe(false)
    expect(decide(viewer, "POST", "/admin//Companies").allowed).toBe(false)
  })

  it("keeps role management to Super Admins", () => {
    expect(decide(editor, "GET", "/admin/access-control/roles")).toEqual({
      allowed: false,
      reason: "super_admin_only",
    })
    expect(decide(superAdmin, "POST", "/admin/access-control/roles").allowed).toBe(true)
  })

  it("always allows reading your own access", () => {
    expect(decide(viewer, "GET", "/admin/access-control/me").allowed).toBe(true)
  })

  it("lets users update their own profile only", () => {
    expect(decide(viewer, "POST", "/admin/users/user_1").allowed).toBe(true)
    expect(decide(viewer, "POST", "/admin/users/user_2").allowed).toBe(false)
  })

  it("reads the path from an absolute-form target", () => {
    expect(
      decide(viewer, "POST", "http://evil.example/ADMIN/access-control/users/user_1/roles")
    ).toEqual({ allowed: false, reason: "super_admin_only" })
    expect(decide(viewer, "GET", "http://h/admin/api-keys").allowed).toBe(false)
  })

  it("refuses paths it can't place", () => {
    expect(decide(viewer, "GET", "/store/products").allowed).toBe(false)
  })

  it("keeps API key and workflow-run writes to Super Admins", () => {
    const keys = { is_super_admin: false, granted: ["settings_api_keys:view"] }
    expect(decide(keys, "POST", "/admin/api-keys").allowed).toBe(false)
    expect(decide(keys, "GET", "/admin/api-keys").allowed).toBe(true)
    expect(decide(viewer, "POST", "/admin/workflows-executions/x/run").allowed).toBe(false)
  })

  it("keeps password resets to Super Admins", () => {
    const users = { is_super_admin: false, granted: ["settings_users:edit"] }
    expect(decide(users, "POST", "/admin/users/user_2/reset-password").allowed).toBe(false)
  })

  it("hides invite tokens without view", () => {
    expect(decide(viewer, "GET", "/admin/invites").allowed).toBe(false)
    expect(decide(viewer, "POST", "/admin/invites/accept").allowed).toBe(true)
  })

  it("lets Super Admins do anything", () => {
    expect(decide(superAdmin, "DELETE", "/admin/api-keys/key_1").allowed).toBe(true)
  })
})

describe("canViewPage", () => {
  it("needs the area's view permission", () => {
    expect(canViewPage(viewer, "/companies/comp_1")).toBe(true)
    expect(canViewPage(viewer, "/quotes")).toBe(false)
  })

  it("always opens the profile", () => {
    expect(canViewPage(viewer, "/settings/profile")).toBe(true)
  })

  it("opens access control to Super Admins only", () => {
    expect(canViewPage(editor, "/settings/access-control")).toBe(false)
    expect(canViewPage(superAdmin, "/settings/access-control")).toBe(true)
  })

  it("maps nested settings pages to their area", () => {
    expect(areaForPage("/settings/tax-regions/txreg_1")?.key).toBe("settings_regions")
  })
})

describe("decideApiKeyAccess", () => {
  it("keeps secret keys out of Super Admin routes", () => {
    expect(decideApiKeyAccess("/admin/access-control/users/u/roles", "POST").allowed).toBe(false)
    expect(decideApiKeyAccess("/admin/api-keys", "POST").allowed).toBe(false)
    expect(decideApiKeyAccess("/admin/users/u/reset-password", "POST").allowed).toBe(false)
  })

  it("lets secret keys do the rest", () => {
    expect(decideApiKeyAccess("/admin/products", "POST").allowed).toBe(true)
    expect(decideApiKeyAccess("/admin/api-keys", "GET").allowed).toBe(true)
  })
})
