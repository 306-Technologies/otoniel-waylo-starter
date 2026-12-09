import { MedusaError } from "@medusajs/framework/utils"
import { B2B_SETTING_DEFAULTS } from "../defaults"
import { resolveB2BSettings } from "../resolve-settings"

describe("resolveB2BSettings", () => {
  it("returns the defaults when nothing is stored", () => {
    expect(resolveB2BSettings([])).toEqual(B2B_SETTING_DEFAULTS)
  })

  it("applies stored overrides on top of the defaults", () => {
    const settings = resolveB2BSettings([
      { key: "catalog.visibility", value: "login_to_view" },
      { key: "quote.validity_days", value: 14 },
    ])

    expect(settings["catalog.visibility"]).toBe("login_to_view")
    expect(settings["quote.validity_days"]).toBe(14)
    expect(settings["quote.enabled"]).toBe(true)
  })

  it("drops keys that are not in the catalogue", () => {
    const settings = resolveB2BSettings([{ key: "removed.key", value: true }])

    expect(settings).toEqual(B2B_SETTING_DEFAULTS)
  })

  it("throws a MedusaError when a stored value has the wrong type", () => {
    expect(() =>
      resolveB2BSettings([{ key: "quote.enabled", value: "yes" }])
    ).toThrow(MedusaError)
  })

  describe("company roles", () => {
    const permissions = {
      admin: ["manage_company", "manage_employees", "shop"],
      buyer: ["shop"],
      viewer: [],
    }

    it("defaults new employees to buyer", () => {
      expect(resolveB2BSettings([])["company.default_role"]).toBe("buyer")
    })

    it("accepts a full permission map", () => {
      const settings = resolveB2BSettings([
        { key: "company.role_permissions", value: permissions },
      ])

      expect(settings["company.role_permissions"]).toEqual(permissions)
    })

    it.each([
      ["a missing role", { admin: ["shop"], buyer: ["shop"] }],
      ["the fixed owner role", { ...permissions, owner: ["shop"] }],
      ["an unknown permission", { ...permissions, buyer: ["delete_company"] }],
      ["a repeated permission", { ...permissions, buyer: ["shop", "shop"] }],
    ])("rejects a map with %s", (_case, value) => {
      expect(() =>
        resolveB2BSettings([{ key: "company.role_permissions", value }])
      ).toThrow(MedusaError)
    })

    it("rejects owner as the default role", () => {
      expect(() =>
        resolveB2BSettings([{ key: "company.default_role", value: "owner" }])
      ).toThrow(MedusaError)
    })
  })
})
