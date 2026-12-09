import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import {
  createPublishableKey,
  signUpCustomer,
} from "../helpers/customer-auth"

jest.setTimeout(60 * 1000)

type Address = { id: string; type: string; is_default: boolean }
type ErrorResponse = { status: number; data: { code?: string; message: string } }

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

    const member = async (companyId: string, role: string) => {
      const { customerId, headers } = await signUpCustomer(
        api,
        publishableKey,
        `member-${++emailCount}@example.test`
      )
      await api.post(
        `/admin/companies/${companyId}/employees`,
        { customer_id: customerId, role },
        { headers: adminHeaders }
      )
      return headers
    }

    const addressBody = (body: Record<string, unknown>) => ({
      address_1: "100 Dock Road",
      country_code: "us",
      ...body,
    })

    describe("GET /store/companies/me", () => {
      it("returns null without a company", async () => {
        const { headers } = await signUpCustomer(
          api,
          publishableKey,
          "solo@example.test"
        )

        const response = await api.get("/store/companies/me", { headers })

        expect(response.data).toEqual({ company: null })
      })

      it("leaves out merchant-only fields", async () => {
        const companyId = await createCompany("Northwind")
        const headers = await member(companyId, "viewer")

        const response = await api.get("/store/companies/me", { headers })

        expect(response.data.company).toEqual(
          expect.objectContaining({ id: companyId, name: "Northwind" })
        )
        expect(Object.keys(response.data.company).sort()).toEqual(
          [
            "created_at",
            "currency_code",
            "email",
            "id",
            "name",
            "phone",
            "status",
            "tax_id",
            "updated_at",
          ].sort()
        )
      })
    })

    describe("an active company", () => {
      let owner: Record<string, string>
      let buyer: Record<string, string>

      beforeEach(async () => {
        const companyId = await createCompany("Northwind")
        owner = await member(companyId, "owner")
        buyer = await member(companyId, "buyer")
      })

      it("lets an owner update contact details", async () => {
        const response = await api.post(
          "/store/companies/me",
          { phone: "+1 555 0199", tax_id: "12-3456789" },
          { headers: owner }
        )

        expect(response.data.company).toEqual(
          expect.objectContaining({ phone: "+1 555 0199", tax_id: "12-3456789" })
        )
      })

      it("forbids a buyer from updating", async () => {
        const response = await fail(
          api.post("/store/companies/me", { phone: "1" }, { headers: buyer })
        )

        expect([response.status, response.data.code]).toEqual([
          403,
          "permission_denied",
        ])
      })

      it("rejects merchant-only fields", async () => {
        const response = await fail(
          api.post(
            "/store/companies/me",
            { currency_code: "eur" },
            { headers: owner }
          )
        )

        expect(response.status).toBe(400)
      })

      it("lets any employee read addresses but only managers change them", async () => {
        const first = await api.post(
          "/store/companies/me/addresses",
          addressBody({ type: "shipping", is_default: true }),
          { headers: owner }
        )
        const second = await api.post(
          "/store/companies/me/addresses",
          addressBody({ type: "shipping", is_default: true }),
          { headers: owner }
        )
        const list = await api.get("/store/companies/me/addresses", {
          headers: buyer,
        })
        const buyerWrite = await fail(
          api.post(
            "/store/companies/me/addresses",
            addressBody({ type: "billing" }),
            { headers: buyer }
          )
        )

        expect(
          list.data.addresses
            .filter((a: Address) => a.is_default)
            .map((a: Address) => a.id)
        ).toEqual([second.data.address.id])
        expect(list.data.addresses.map((a: Address) => a.id)).toContain(
          first.data.address.id
        )
        expect([buyerWrite.status, buyerWrite.data.code]).toEqual([
          403,
          "permission_denied",
        ])
      })

      it("updates and deletes an address", async () => {
        const created = await api.post(
          "/store/companies/me/addresses",
          addressBody({ type: "billing" }),
          { headers: owner }
        )
        const id = created.data.address.id

        const updated = await api.post(
          `/store/companies/me/addresses/${id}`,
          { city: "Columbus" },
          { headers: owner }
        )
        const removed = await api.delete(`/store/companies/me/addresses/${id}`, {
          headers: owner,
        })

        expect(updated.data.address.city).toBe("Columbus")
        expect(removed.data).toEqual({
          id,
          object: "company_address",
          deleted: true,
        })
      })

      it("hides another company's address", async () => {
        const otherCompany = await createCompany("Contoso")
        const otherOwner = await member(otherCompany, "owner")
        const other = await api.post(
          "/store/companies/me/addresses",
          addressBody({ type: "billing" }),
          { headers: otherOwner }
        )
        const otherId = other.data.address.id

        const update = await fail(
          api.post(
            `/store/companies/me/addresses/${otherId}`,
            { city: "Elsewhere" },
            { headers: owner }
          )
        )
        const remove = await fail(
          api.delete(`/store/companies/me/addresses/${otherId}`, {
            headers: owner,
          })
        )

        expect(update.status).toBe(404)
        expect(remove.status).toBe(404)
      })
    })

    it("lets a pending company read but not write", async () => {
      const companyId = await createCompany("Pending Supply", "pending")
      const owner = await member(companyId, "owner")

      const company = await api.get("/store/companies/me", { headers: owner })
      const addresses = await api.get("/store/companies/me/addresses", {
        headers: owner,
      })
      const update = await fail(
        api.post("/store/companies/me", { phone: "1" }, { headers: owner })
      )
      const addAddress = await fail(
        api.post(
          "/store/companies/me/addresses",
          addressBody({ type: "billing" }),
          { headers: owner }
        )
      )

      expect(company.data.company.status).toBe("pending")
      expect(addresses.data.addresses).toEqual([])
      expect([update.status, update.data.code]).toEqual([
        400,
        "company_not_active",
      ])
      expect([addAddress.status, addAddress.data.code]).toEqual([
        400,
        "company_not_active",
      ])
    })
  },
})
