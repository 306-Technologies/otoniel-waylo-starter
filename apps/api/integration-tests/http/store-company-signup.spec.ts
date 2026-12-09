import type {
  IAuthModuleService,
  ICustomerModuleService,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import {
  createPublishableKey,
  signUpCustomer,
} from "../helpers/customer-auth"

jest.setTimeout(60 * 1000)

// The api doesn't import plugin implementation, so services are typed here
// with only what the test calls.
type CompanyService = {
  createEmployees: (...args: unknown[]) => Promise<unknown>
}
type SettingsService = {
  createB2BSettings: (data: { key: string; value: unknown }) => Promise<unknown>
}
type ErrorResponse = { status: number; data: { code?: string; message: string } }

const PASSWORD = "supersecret-test-password"
const company = {
  name: "Northwind Supply",
  email: "purchasing@northwind.example",
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let publishableKey: string
    let adminHeaders: Record<string, string>

    beforeEach(async () => {
      publishableKey = await createPublishableKey(getContainer())
      adminHeaders = await createAdminHeaders(getContainer())
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response
      )

    const storeHeaders = (token: string) => ({
      "x-publishable-api-key": publishableKey,
      authorization: `Bearer ${token}`,
    })

    // A registration token: an auth identity with no customer yet.
    const register = async (email: string) => {
      const response = await api.post("/auth/customer/emailpass/register", {
        email,
        password: PASSWORD,
      })
      return response.data.token as string
    }

    const signup = (token: string, body: Record<string, unknown>) =>
      api.post("/store/companies", body, { headers: storeHeaders(token) })

    it("signs up a new customer with a company and makes them owner", async () => {
      const token = await register("jordan@northwind.example")

      const response = await signup(token, {
        company,
        customer: {
          email: "jordan@northwind.example",
          first_name: "Jordan",
          last_name: "Lee",
        },
      })
      const refreshed = await api.post(
        "/auth/token/refresh",
        {},
        { headers: { authorization: `Bearer ${token}` } }
      )
      const membership = await api.get("/store/companies/me/membership", {
        headers: storeHeaders(refreshed.data.token),
      })
      const employees = await api.get(
        `/admin/companies/${response.data.company.id}/employees`,
        { headers: adminHeaders }
      )
      const [customer] = await getContainer()
        .resolve<ICustomerModuleService>(Modules.CUSTOMER)
        .listCustomers(
          { email: "jordan@northwind.example" },
          { relations: ["groups"] }
        )

      expect(response.status).toBe(201)
      expect(response.data.company).toEqual(
        expect.objectContaining({ name: company.name, status: "active" })
      )
      expect(membership.data.membership).toEqual(
        expect.objectContaining({
          company_id: response.data.company.id,
          role: "owner",
          status: "active",
        })
      )
      expect(employees.data.employees).toHaveLength(1)
      expect(customer?.groups).toHaveLength(1)
    })

    it("needs customer details with a registration token", async () => {
      const token = await register("nodetails@example.test")

      const response = await fail(signup(token, { company }))

      expect([response.status, response.data.code]).toEqual([
        400,
        "customer_required",
      ])
    })

    it("signs up a signed-in customer without a company", async () => {
      const { headers } = await signUpCustomer(
        api,
        publishableKey,
        "existing@example.test"
      )

      const response = await api.post("/store/companies", { company }, { headers })
      const membership = await api.get("/store/companies/me/membership", {
        headers,
      })

      expect(response.status).toBe(201)
      expect(membership.data.membership.role).toBe("owner")
    })

    it("refuses customer details from a signed-in customer", async () => {
      const { headers } = await signUpCustomer(
        api,
        publishableKey,
        "signedin@example.test"
      )

      const response = await fail(
        api.post(
          "/store/companies",
          { company, customer: { email: "other@example.test" } },
          { headers }
        )
      )

      expect([response.status, response.data.code]).toEqual([
        400,
        "customer_not_allowed",
      ])
    })

    it("refuses a customer who already has a company", async () => {
      const { headers } = await signUpCustomer(
        api,
        publishableKey,
        "twice@example.test"
      )
      await api.post("/store/companies", { company }, { headers })

      const response = await fail(
        api.post(
          "/store/companies",
          { company: { ...company, name: "Second Co" } },
          { headers }
        )
      )

      expect([response.status, response.data.code]).toEqual([
        400,
        "already_in_company",
      ])
    })

    it("needs authentication", async () => {
      const response = await fail(
        api.post(
          "/store/companies",
          { company },
          { headers: { "x-publishable-api-key": publishableKey } }
        )
      )

      expect(response.status).toBe(401)
    })

    it("creates a pending company when the tenant requires approval", async () => {
      await getContainer()
        .resolve<SettingsService>("b2bSettings")
        .createB2BSettings({
          key: "company.signup_requires_approval",
          value: true,
        })
      const { headers } = await signUpCustomer(
        api,
        publishableKey,
        "approval@example.test"
      )

      const response = await api.post("/store/companies", { company }, { headers })

      expect(response.data.company.status).toBe("pending")
    })

    it("rolls everything back when adding the owner fails", async () => {
      const email = "rollback@northwind.example"
      const token = await register(email)
      const companies = getContainer().resolve<CompanyService>("company")
      jest
        .spyOn(companies, "createEmployees")
        .mockRejectedValueOnce(new Error("owner failed"))

      const response = await fail(
        signup(token, { company, customer: { email } })
      )
      const customers = getContainer().resolve<ICustomerModuleService>(
        Modules.CUSTOMER
      )
      const listed = await api.get("/admin/companies", { headers: adminHeaders })

      expect(response.status).toBe(500)
      expect(listed.data.companies).toEqual([])
      expect(await customers.listCustomerGroups({ name: company.name })).toEqual(
        []
      )
      expect(await customers.listCustomers({ email })).toEqual([])

      const auth = getContainer().resolve<IAuthModuleService>(Modules.AUTH)
      const [provider] = await auth.listProviderIdentities({ entity_id: email })
      const identity = await auth.retrieveAuthIdentity(
        provider?.auth_identity_id ?? ""
      )

      expect(identity.app_metadata ?? {}).not.toHaveProperty("customer_id")

      // The token is still a plain registration token, so signing up works.
      const retry = await signup(token, { company, customer: { email } })

      expect(retry.status).toBe(201)
    })
  },
})
