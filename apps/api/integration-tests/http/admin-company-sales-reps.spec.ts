import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(60 * 1000)

type SalesRep = {
  id: string
  company_id: string
  user_id: string
  user: { id: string; email: string } | null
}
type ErrorResponse = { status: number; data: { message: string } }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>
    let userId: string
    let companyId: string

    beforeEach(async () => {
      headers = await createAdminHeaders(getContainer())
      userId = (await api.get("/admin/users/me", { headers })).data.user.id
      companyId = await createCompany("Northwind Supply")
    })

    async function createCompany(name: string): Promise<string> {
      const response = await api.post(
        "/admin/companies",
        {
          name,
          email: `buying@${name.toLowerCase().replace(/\W/g, "")}.example`,
        },
        { headers },
      )
      return response.data.company.id
    }

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response,
      )

    const assign = async (company: string, user = userId): Promise<SalesRep> => {
      const response = await api.post(
        `/admin/companies/${company}/sales-reps`,
        { user_id: user },
        { headers },
      )
      expect(response.status).toBe(201)
      return response.data.sales_rep
    }

    const myCompanyIds = async (): Promise<string[]> => {
      const response = await api.get("/admin/sales-reps/me/companies", {
        headers,
      })
      return response.data.companies.map((company: { id: string }) => company.id)
    }

    it("assigns a sales rep and lists them with their user", async () => {
      const salesRep = await assign(companyId)

      expect(salesRep).toMatchObject({
        company_id: companyId,
        user_id: userId,
        user: { id: userId },
      })

      const response = await api.get(`/admin/companies/${companyId}/sales-reps`, {
        headers,
      })

      expect(response.data.count).toBe(1)
      expect(response.data.sales_reps[0].id).toBe(salesRep.id)
    })

    it("lists only the signed-in user's companies", async () => {
      const other = await createCompany("Contoso Wholesale")
      await createCompany("Fabrikam Trading")
      await assign(companyId)
      await assign(other)

      expect((await myCompanyIds()).sort()).toEqual([companyId, other].sort())
    })

    it("refuses unauthenticated calls and a bad body", async () => {
      const anonymous = await fail(api.get(`/admin/companies/${companyId}/sales-reps`))
      const noUser = await fail(
        api.post(`/admin/companies/${companyId}/sales-reps`, {}, { headers }),
      )
      const extra = await fail(
        api.post(
          `/admin/companies/${companyId}/sales-reps`,
          { user_id: userId, company_id: "comp_other" },
          { headers },
        ),
      )

      expect([anonymous.status, noUser.status, extra.status]).toEqual([401, 400, 400])
    })

    it("refuses a duplicate assignment", async () => {
      await assign(companyId)

      const response = await fail(
        api.post(
          `/admin/companies/${companyId}/sales-reps`,
          { user_id: userId },
          { headers },
        ),
      )

      expect(response.status).toBe(422)
    })

    it("returns 404 listing an unknown company's sales reps", async () => {
      const response = await fail(
        api.get("/admin/companies/comp_missing/sales-reps", { headers }),
      )

      expect(response.status).toBe(404)
    })

    it("refuses sorting my companies by a company field", async () => {
      const response = await fail(
        api.get("/admin/sales-reps/me/companies?order=name", { headers }),
      )

      expect(response.status).toBe(400)
    })

    it("lists no companies for a secret API key", async () => {
      await assign(companyId)
      const created = await api.post(
        "/admin/api-keys",
        { title: "Integration", type: "secret" },
        { headers },
      )
      const key = { authorization: `Basic ${created.data.api_key.token}` }

      const response = await api.get("/admin/sales-reps/me/companies", {
        headers: key,
      })

      expect(response.data).toMatchObject({ companies: [], count: 0 })
    })

    it("returns 404 for an unknown company or user", async () => {
      const unknownCompany = await fail(
        api.post(
          "/admin/companies/comp_missing/sales-reps",
          { user_id: userId },
          { headers },
        ),
      )
      const unknownUser = await fail(
        api.post(
          `/admin/companies/${companyId}/sales-reps`,
          { user_id: "user_missing" },
          { headers },
        ),
      )

      expect(unknownCompany.status).toBe(404)
      expect(unknownUser.status).toBe(404)
    })

    it("removes a sales rep and allows assigning them again", async () => {
      const salesRep = await assign(companyId)

      const response = await api.delete(
        `/admin/companies/${companyId}/sales-reps/${userId}`,
        { headers },
      )

      expect(response.data).toEqual({
        id: salesRep.id,
        object: "sales_rep_assignment",
        deleted: true,
      })
      expect(await myCompanyIds()).toEqual([])

      const missing = await fail(
        api.delete(`/admin/companies/${companyId}/sales-reps/${userId}`, {
          headers,
        }),
      )

      expect(missing.status).toBe(404)
      await assign(companyId)
    })

    it("removes a deleted user from every company's sales reps", async () => {
      const other = await createCompany("Contoso Wholesale")
      const repHeaders = await createAdminHeaders(getContainer())
      const repId = (await api.get("/admin/users/me", { headers: repHeaders }))
        .data.user.id
      await assign(companyId, repId)
      await assign(other, repId)

      await api.delete(`/admin/users/${repId}`, { headers })

      const remaining = async () => {
        const lists = await Promise.all(
          [companyId, other].map((company) =>
            api.get(`/admin/companies/${company}/sales-reps`, { headers }),
          ),
        )
        return lists.reduce((total, list) => total + list.data.count, 0)
      }
      const end = Date.now() + 10_000
      while ((await remaining()) > 0) {
        if (Date.now() > end) {
          throw new Error("the user's assignments were not removed")
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
    })

    it("drops a deleted company from the sales rep's companies", async () => {
      await assign(companyId)

      await api.delete(`/admin/companies/${companyId}`, { headers })

      expect(await myCompanyIds()).toEqual([])
    })
  },
})
