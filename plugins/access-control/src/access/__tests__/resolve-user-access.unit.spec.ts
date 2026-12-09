import { resolveUserAccess } from "../resolve-user-access"

const viewer = {
  id: "role_viewer",
  name: "Viewer",
  is_super_admin: false,
  permissions: ["orders:view"],
}
const sales = {
  id: "role_sales",
  name: "Sales",
  is_super_admin: false,
  permissions: ["orders:view", "quotes:edit"],
}

describe("resolveUserAccess", () => {
  it("merges the permissions of every role", () => {
    const access = resolveUserAccess({
      user_id: "user_1",
      assigned: [viewer, sales],
      fallback: viewer,
      bootstrap: false,
    })
    expect(access.granted).toEqual(["orders:view", "quotes:edit"])
    expect(access.uses_fallback_role).toBe(false)
  })

  it("falls back to Viewer without a role", () => {
    const access = resolveUserAccess({
      user_id: "user_1",
      assigned: [],
      fallback: viewer,
      bootstrap: false,
    })
    expect(access.roles).toEqual([
      { id: "role_viewer", name: "Viewer", is_super_admin: false },
    ])
    expect(access.is_super_admin).toBe(false)
  })

  it("makes everyone a Super Admin before anyone holds a role", () => {
    expect(
      resolveUserAccess({
        user_id: "user_1",
        assigned: [],
        fallback: viewer,
        bootstrap: true,
      }).is_super_admin
    ).toBe(true)
  })

  it("grants nothing without a fallback role", () => {
    expect(
      resolveUserAccess({
        user_id: "user_1",
        assigned: [],
        fallback: null,
        bootstrap: false,
      }).granted
    ).toEqual([])
  })
})
