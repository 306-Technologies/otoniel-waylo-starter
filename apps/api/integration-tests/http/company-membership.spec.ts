import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import {
  createPublishableKey,
  signUpCustomer,
} from "../helpers/customer-auth"

jest.setTimeout(60 * 1000)

// The api doesn't import plugin implementation, so the company service is
// typed here with only what the test calls.
type CompanyService = {
  createCompanies: (data: {
    name: string
    email: string
    currency_code: string
    customer_group_id: string
    status?: "pending" | "active" | "suspended"
    settings_override?: {
      "company.role_permissions"?: Partial<
        Record<"admin" | "buyer" | "viewer", string[]>
      >
    }
  }) => Promise<{ id: string }>
  createEmployees: (data: {
    company_id: string
    customer_id: string
    role: "owner" | "admin" | "buyer" | "viewer"
    status?: "invited" | "active" | "removed"
  }) => Promise<{ id: string }>
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let publishableKey: string
    let companies: CompanyService

    beforeEach(async () => {
      const container = getContainer()
      publishableKey = await createPublishableKey(container)
      companies = container.resolve<CompanyService>("company")
    })

    const signUp = (email: string) =>
      signUpCustomer(api, publishableKey, email)

    const getMembership = (headers: Record<string, string>) =>
      api.get("/store/companies/me/membership", { headers })

    let groupCount = 0
    const createCompany = (
      data: Partial<Parameters<CompanyService["createCompanies"]>[0]> = {},
    ) =>
      companies.createCompanies({
        name: "Northwind Supply",
        email: "purchasing@northwind.example",
        currency_code: "usd",
        customer_group_id: `cusgroup_test_${++groupCount}`,
        ...data,
      })

    describe("GET /store/companies/me/membership", () => {
      it("requires a signed-in customer", async () => {
        const response = await api
          .get("/store/companies/me/membership", {
            headers: { "x-publishable-api-key": publishableKey },
          })
          .catch((error: { response: unknown }) => error.response)

        expect(response).toMatchObject({ status: 401 })
      })

      it("returns null when the customer has no company", async () => {
        const { headers } = await signUp("solo@example.test")

        const response = await getMembership(headers)

        expect(response.status).toBe(200)
        expect(response.data).toEqual({ membership: null })
      })

      it("gives an owner every permission", async () => {
        const { customerId, headers } = await signUp("owner@example.test")
        const company = await createCompany()
        const employee = await companies.createEmployees({
          company_id: company.id,
          customer_id: customerId,
          role: "owner",
        })

        const response = await getMembership(headers)

        expect(response.data.membership).toEqual({
          company_id: company.id,
          employee_id: employee.id,
          role: "owner",
          status: "active",
          company_status: "active",
          permissions: [
            "manage_company",
            "manage_employees",
            "manage_billing",
            "approve",
            "view_company_orders",
            "view_company_quotes",
            "shop",
          ],
        })
      })

      it("applies the tenant default and the company override", async () => {
        const plain = await signUp("buyer@example.test")
        const overridden = await signUp("buyer-2@example.test")
        const tenantDefault = await createCompany()
        const withOverride = await createCompany({
          settings_override: {
            "company.role_permissions": {
              buyer: ["shop", "view_company_orders"],
            },
          },
        })
        await companies.createEmployees({
          company_id: tenantDefault.id,
          customer_id: plain.customerId,
          role: "buyer",
        })
        await companies.createEmployees({
          company_id: withOverride.id,
          customer_id: overridden.customerId,
          role: "buyer",
        })

        const [plainResponse, overriddenResponse] = await Promise.all([
          getMembership(plain.headers),
          getMembership(overridden.headers),
        ])

        expect(plainResponse.data.membership.permissions).toEqual(["shop"])
        expect(overriddenResponse.data.membership.permissions).toEqual([
          "shop",
          "view_company_orders",
        ])
      })

      it("reports a pending company", async () => {
        const { customerId, headers } = await signUp("pending@example.test")
        const company = await createCompany({ status: "pending" })
        await companies.createEmployees({
          company_id: company.id,
          customer_id: customerId,
          role: "owner",
        })

        const response = await getMembership(headers)

        expect(response.data.membership.company_status).toBe("pending")
      })

      it("treats a removed employee as having no company", async () => {
        const { customerId, headers } = await signUp("removed@example.test")
        const company = await createCompany()
        await companies.createEmployees({
          company_id: company.id,
          customer_id: customerId,
          role: "buyer",
          status: "removed",
        })

        const response = await getMembership(headers)

        expect(response.data).toEqual({ membership: null })
      })
    })
  },
})
