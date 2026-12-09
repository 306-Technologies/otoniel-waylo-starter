import { ACCESS_AREAS } from "../areas"
import {
  ACCESS_PERMISSION_KEYS,
  actionForMethod,
  areaLevels,
  DEFAULT_ROLES,
  levelForArea,
  nextRolePermissions,
  permissionsForLevel,
  permissionsForLevels,
  unknownPermissionKeys,
} from "../permissions"

describe("permissions", () => {
  it("has unique area keys", () => {
    const keys = ACCESS_AREAS.map((area) => area.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it("offers an area's own actions when it has no routes", () => {
    const mcp = ACCESS_AREAS.find((area) => area.key === "mcp")
    if (!mcp) {
      throw new Error("the mcp area is missing")
    }
    expect(areaLevels(mcp)).toEqual(["none", "view", "edit"])
    expect(ACCESS_PERMISSION_KEYS).toEqual(expect.arrayContaining(["mcp:view", "mcp:edit"]))
    expect(ACCESS_PERMISSION_KEYS).not.toContain("mcp:delete")
    expect(permissionsForLevel("mcp", "edit")).toEqual(["mcp:view", "mcp:edit"])
  })

  it("maps methods to actions", () => {
    expect(actionForMethod("get")).toBe("view")
    expect(actionForMethod("DELETE")).toBe("delete")
    expect(actionForMethod("POST")).toBe("edit")
  })

  it("expands levels to permission keys", () => {
    expect(permissionsForLevel("quotes", "edit")).toEqual(["quotes:view", "quotes:edit"])
    expect(permissionsForLevel("quotes", "none")).toEqual([])
    expect(permissionsForLevel("missing", "full")).toEqual([])
  })

  it("reads an area's level back from its keys", () => {
    expect(levelForArea("quotes", ["quotes:view", "quotes:edit"])).toBe("edit")
    expect(levelForArea("quotes", ["quotes:view", "quotes:edit", "quotes:delete"])).toBe("full")
    expect(levelForArea("quotes", ["orders:view"])).toBe("none")
  })

  it("round-trips levels through permission keys", () => {
    const keys = permissionsForLevels({ quotes: "full", orders: "view", products: "none" })
    expect(levelForArea("quotes", keys)).toBe("full")
    expect(levelForArea("orders", keys)).toBe("view")
    expect(levelForArea("products", keys)).toBe("none")
    expect(permissionsForLevels({ settings_api_keys: "full" })).toEqual(["settings_api_keys:view"])
  })

  it("keeps partial keys of areas whose level didn't change", () => {
    const current = ["settings_invites:edit", "quotes:view"]
    const levels = { settings_invites: levelForArea("settings_invites", current), quotes: "full" as const }
    const next = nextRolePermissions(current, levels)
    expect(next).toContain("settings_invites:edit")
    expect(next).not.toContain("settings_invites:view")
    expect(next).toEqual(expect.arrayContaining(["quotes:view", "quotes:edit", "quotes:delete"]))
    expect(nextRolePermissions(current, { ...levels, settings_invites: "none" })).not.toContain(
      "settings_invites:edit"
    )
  })

  it("flags unknown keys", () => {
    expect(unknownPermissionKeys(["quotes:view", "quotes:fly"])).toEqual(["quotes:fly"])
  })

  it("seeds roles with known keys and no settings below Super Admin", () => {
    for (const role of DEFAULT_ROLES) {
      expect(unknownPermissionKeys(role.permissions)).toEqual([])
      expect(role.permissions.some((key) => key.startsWith("settings_"))).toBe(false)
    }
    expect(ACCESS_PERMISSION_KEYS).toContain("companies:delete")
  })
})
