import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import {
  createPublishableKey,
  signUpCustomer,
} from "../helpers/customer-auth"

jest.setTimeout(60 * 1000)

type Employee = { id: string; role: string; customer_id: string }
type ErrorResponse = { status: number; data: { code?: string; message: string } }
type Member = { customerId: string; employeeId: string; headers: Record<string, string> }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let adminHeaders: Record<string, string>
    let publishableKey: string
    let emailCount = 0

    beforeEach(async () => {
      adminHeaders = await createAdminHeaders(getContainer())
      publishableKey = await createPublishableKey(getContainer())
    })

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response
      )

    const createCompany = async (name: string, status = "active") => {
      const response = await api.post(
        "/admin/companies",
        {
          name,
          email: `buying@${name.replace(/\W/g, "").toLowerCase()}.example`,
          status,
        },
        { headers: adminHeaders }
      )
      return response.data.company.id as string
    }

    // A signed-up customer added to the company by the merchant.
    const member = async (companyId: string, role: string): Promise<Member> => {
      const { customerId, headers } = await signUpCustomer(
        api,
        publishableKey,
        `member-${++emailCount}@example.test`
      )
      const response = await api.post(
        `/admin/companies/${companyId}/employees`,
        { customer_id: customerId, role },
        { headers: adminHeaders }
      )
      return { customerId, employeeId: response.data.employee.id, headers }
    }

    const path = (id = "") =>
      `/store/companies/me/employees${id ? `/${id}` : ""}`

    describe("an active company", () => {
      let owner: Member
      let admin: Member
      let buyer: Member

      beforeEach(async () => {
        const companyId = await createCompany("Northwind")
        owner = await member(companyId, "owner")
        admin = await member(companyId, "admin")
        buyer = await member(companyId, "buyer")
      })

      it("lists employees for a caller with manage_employees", async () => {
        const response = await api.get(path(), { headers: owner.headers })

        expect(
          response.data.employees.map((e: Employee) => e.role).sort()
        ).toEqual(["admin", "buyer", "owner"])
      })

      it("forbids a buyer", async () => {
        const list = await fail(api.get(path(), { headers: buyer.headers }))
        const change = await fail(
          api.post(
            path(admin.employeeId),
            { role: "viewer" },
            { headers: buyer.headers }
          )
        )

        expect([list.status, list.data.code]).toEqual([403, "permission_denied"])
        expect([change.status, change.data.code]).toEqual([
          403,
          "permission_denied",
        ])
      })

      it("lets an admin change a buyer but not touch owners", async () => {
        const changed = await api.post(
          path(buyer.employeeId),
          { role: "viewer" },
          { headers: admin.headers }
        )
        const promote = await fail(
          api.post(
            path(buyer.employeeId),
            { role: "owner" },
            { headers: admin.headers }
          )
        )
        const removeOwner = await fail(
          api.delete(path(owner.employeeId), { headers: admin.headers })
        )

        expect(changed.data.employee.role).toBe("viewer")
        expect([promote.status, promote.data.code]).toEqual([
          403,
          "owner_required",
        ])
        expect([removeOwner.status, removeOwner.data.code]).toEqual([
          403,
          "owner_required",
        ])
      })

      it("stops callers changing themselves", async () => {
        const response = await fail(
          api.post(
            path(owner.employeeId),
            { role: "admin" },
            { headers: owner.headers }
          )
        )

        expect([response.status, response.data.code]).toEqual([
          400,
          "self_modification",
        ])
      })

      it("removes an employee, who then has no company", async () => {
        const removed = await api.delete(path(buyer.employeeId), {
          headers: owner.headers,
        })
        const membership = await api.get("/store/companies/me/membership", {
          headers: buyer.headers,
        })

        expect(removed.data).toEqual({
          id: buyer.employeeId,
          object: "employee",
          deleted: true,
        })
        expect(membership.data).toEqual({ membership: null })
      })

      it("hides another company's employee", async () => {
        const otherCompany = await createCompany("Contoso")
        const outsider = await member(otherCompany, "buyer")

        const response = await fail(
          api.delete(path(outsider.employeeId), { headers: owner.headers })
        )

        expect(response.status).toBe(404)
      })
    })

    it("lets a pending company read its employees but not change them", async () => {
      const companyId = await createCompany("Pending Supply", "pending")
      const owner = await member(companyId, "owner")
      const buyer = await member(companyId, "buyer")

      const list = await api.get(path(), { headers: owner.headers })
      const change = await fail(
        api.post(
          path(buyer.employeeId),
          { role: "viewer" },
          { headers: owner.headers }
        )
      )

      expect(list.data.employees).toHaveLength(2)
      expect([change.status, change.data.code]).toEqual([
        400,
        "company_not_active",
      ])
    })

    it("returns 404 to a customer with no company", async () => {
      const { headers } = await signUpCustomer(
        api,
        publishableKey,
        "solo@example.test"
      )

      const response = await fail(api.get(path(), { headers }))

      expect(response.status).toBe(404)
    })
  },
})
