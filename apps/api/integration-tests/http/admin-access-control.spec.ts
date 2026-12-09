import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { seedAccessRolesWorkflow } from "@waylo-commerce/access-control/workflows"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(60 * 1000)

type ErrorResponse = { status: number; data: { type: string; message: string } }
type AccessRoleBody = {
  access_role: { id: string; name: string; is_super_admin: boolean }
}
type AccessRolesBody = { access_roles: AccessRoleBody["access_role"][] }
type ApiKeyBody = { api_key: { token: string } }
type MeBody = {
  access: { user_id: string; is_super_admin: boolean; uses_fallback_role: boolean }
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let superAdmin: Record<string, string>
    let viewer: Record<string, string>
    let viewerId: string
    let superAdminId: string

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response
      )

    beforeEach(async () => {
      const container = getContainer()
      superAdmin = await createAdminHeaders(container)
      const me: MeBody = (
        await api.get("/admin/access-control/me", { headers: superAdmin })
      ).data
      superAdminId = me.access.user_id
      await seedAccessRolesWorkflow(container).run({
        input: { user_ids: [superAdminId] },
      })

      viewer = await createAdminHeaders(container)
      const viewerMe: MeBody = (
        await api.get("/admin/access-control/me", { headers: viewer })
      ).data
      viewerId = viewerMe.access.user_id
    })

    it("treats a user without a role as a Viewer", async () => {
      const data: MeBody = (
        await api.get("/admin/access-control/me", { headers: viewer })
      ).data

      expect(data.access.is_super_admin).toBe(false)
      expect(data.access.uses_fallback_role).toBe(true)
    })

    it("lets a Viewer read but not change", async () => {
      expect((await api.get("/admin/companies", { headers: viewer })).status).toBe(200)

      const refused = await fail(
        api.post("/admin/companies", { name: "Northwind" }, { headers: viewer })
      )
      expect(refused.status).toBe(403)
      expect(refused.data.message).toContain("companies:edit")
    })

    it("hides restricted areas from a Viewer, whatever the path's case", async () => {
      expect((await fail(api.get("/admin/api-keys", { headers: viewer }))).status).toBe(403)
      expect((await fail(api.get("/admin/API-Keys/", { headers: viewer }))).status).toBe(403)
      expect((await api.get("/admin/api-keys", { headers: superAdmin })).status).toBe(200)
    })

    it("keeps role management to Super Admins", async () => {
      const refused = await fail(
        api.get("/admin/access-control/roles", { headers: viewer })
      )
      expect(refused.status).toBe(403)
    })

    it("shows one user's roles to Super Admins only", async () => {
      const data: { user: { id: string; role_ids: string[] } } = (
        await api.get(`/admin/access-control/users/${viewerId}`, { headers: superAdmin })
      ).data
      expect(data.user).toMatchObject({ id: viewerId, role_ids: [] })

      expect(
        (await fail(api.get(`/admin/access-control/users/${viewerId}`, { headers: viewer })))
          .status
      ).toBe(403)
      expect(
        (await fail(api.get("/admin/access-control/users/user_missing", { headers: superAdmin })))
          .status
      ).toBe(404)
    })

    it("applies a new role at once", async () => {
      const created: AccessRoleBody = (
        await api.post(
          "/admin/access-control/roles",
          { name: "Sales", permissions: ["companies:view", "companies:edit"] },
          { headers: superAdmin }
        )
      ).data
      await api.post(
        `/admin/access-control/users/${viewerId}/roles`,
        { role_ids: [created.access_role.id] },
        { headers: superAdmin }
      )

      const { status } = await api.post(
        "/admin/companies",
        { name: "Northwind", email: "buyers@northwind.example" },
        { headers: viewer }
      )
      expect(status).toBe(201)
      expect(
        (await fail(api.delete("/admin/companies/comp_missing", { headers: viewer }))).status
      ).toBe(403)
    })

    it("refuses unknown permissions and duplicate names", async () => {
      const unknown = await fail(
        api.post(
          "/admin/access-control/roles",
          { name: "Odd", permissions: ["quotes:fly"] },
          { headers: superAdmin }
        )
      )
      expect(unknown.status).toBe(400)

      const duplicate = await fail(
        api.post("/admin/access-control/roles", { name: "Manager" }, { headers: superAdmin })
      )
      expect(duplicate.status).toBe(422)
    })

    it("never leaves the store without a Super Admin", async () => {
      const refused = await fail(
        api.post(
          `/admin/access-control/users/${superAdminId}/roles`,
          { role_ids: [] },
          { headers: superAdmin }
        )
      )
      expect(refused.status).toBe(400)
    })

    it("protects the Super Admin role", async () => {
      const data: AccessRolesBody = (
        await api.get("/admin/access-control/roles", { headers: superAdmin })
      ).data
      const role = data.access_roles.find((entry) => entry.is_super_admin)
      if (!role) {
        throw new Error("Super Admin role was not seeded")
      }

      expect(
        (
          await fail(
            api.post(
              `/admin/access-control/roles/${role.id}`,
              { permissions: ["orders:view"] },
              { headers: superAdmin }
            )
          )
        ).status
      ).toBe(400)
      expect(
        (await fail(api.delete(`/admin/access-control/roles/${role.id}`, { headers: superAdmin })))
          .status
      ).toBe(400)
    })

    it("keeps a secret API key out of role management", async () => {
      const created: ApiKeyBody = (
        await api.post(
          "/admin/api-keys",
          { title: "Integration", type: "secret" },
          { headers: superAdmin }
        )
      ).data
      const key = { authorization: `Basic ${created.api_key.token}` }

      expect((await api.get("/admin/products", { headers: key })).status).toBe(200)
      const refused = await fail(
        api.post(
          `/admin/access-control/users/${viewerId}/roles`,
          { role_ids: [] },
          { headers: key }
        )
      )
      expect(refused.status).toBe(403)
    })

    it("keeps password resets and Super Admin deletion to Super Admins", async () => {
      expect(
        (
          await fail(
            api.post(`/admin/users/${superAdminId}/reset-password`, {}, { headers: viewer })
          )
        ).status
      ).toBe(403)

      const lastOne = await fail(
        api.delete(`/admin/users/${superAdminId}`, { headers: superAdmin })
      )
      expect(lastOne.status).toBe(400)
    })
  },
})
