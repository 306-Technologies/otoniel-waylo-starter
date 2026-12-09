import type {
  ICustomerModuleService,
  IEventBusModuleService,
  IOrderModuleService,
} from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(60 * 1000)

// The api doesn't import plugin implementation, so the company service is
// typed here with only what the test calls.
type CompanyService = {
  createEmployees: (data: {
    company_id: string
    customer_id: string
    role: "owner" | "admin" | "buyer" | "viewer"
  }) => Promise<{ id: string }>
  retrieveEmployee: (id: string) => Promise<{ status: string }>
  createCompanyAddresses: (data: {
    company_id: string
    type: "billing" | "shipping"
  }) => Promise<{ id: string }>
  listCompanyAddresses: (filters: {
    company_id: string
  }) => Promise<{ id: string }[]>
  createCompanies: (...args: unknown[]) => Promise<unknown>
  softDeleteCompanies: (...args: unknown[]) => Promise<unknown>
}

type ErrorResponse = { status: number; data: { code?: string; message: string } }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>
    let emitted: string[]

    beforeEach(async () => {
      const container = getContainer()
      headers = await createAdminHeaders(container)
      emitted = []
      const eventBus = container.resolve<IEventBusModuleService>(
        Modules.EVENT_BUS
      )
      jest.spyOn(eventBus, "emit").mockImplementation(async (events) => {
        const list = Array.isArray(events) ? events : [events]
        emitted.push(...list.map((event) => event.name))
      })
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

    const createCompany = async (body: Record<string, unknown> = {}) => {
      const response = await api.post(
        "/admin/companies",
        {
          name: "Northwind Supply",
          email: "purchasing@northwind.example",
          ...body,
        },
        { headers }
      )
      return response.data.company
    }

    const customerGroup = (id: string) =>
      getContainer()
        .resolve<ICustomerModuleService>(Modules.CUSTOMER)
        .listCustomerGroups({ id }, { withDeleted: true })
        .then(([group]) => group)

    it("requires an admin", async () => {
      const response = await fail(api.get("/admin/companies"))

      expect(response.status).toBe(401)
    })

    describe("POST /admin/companies", () => {
      it("creates the company with its customer group", async () => {
        const response = await api.post(
          "/admin/companies",
          { name: "Northwind Supply", email: "purchasing@northwind.example" },
          { headers }
        )
        const company = response.data.company

        expect(response.status).toBe(201)
        expect(company).toEqual(
          expect.objectContaining({
            name: "Northwind Supply",
            status: "active",
            settings_override: null,
          })
        )
        expect(company.currency_code).toMatch(/^[a-z]{3}$/)
        expect((await customerGroup(company.customer_group_id))?.name).toBe(
          "Northwind Supply"
        )
        expect(emitted).toContain("company.created")
      })

      it("names the group of a same-named company with a suffix", async () => {
        await createCompany()
        const second = await createCompany()

        expect((await customerGroup(second.customer_group_id))?.name).toBe(
          "Northwind Supply (2)"
        )
      })

      it.each([
        ["an unknown field", { website: "https://northwind.example" }],
        [
          "an owner override",
          { settings_override: { "company.role_permissions": { owner: [] } } },
        ],
        ["an unsupported currency", { currency_code: "xyz" }],
      ])("rejects %s", async (_case, body) => {
        const response = await fail(
          api.post(
            "/admin/companies",
            { name: "Northwind", email: "a@northwind.example", ...body },
            { headers }
          )
        )

        expect(response.status).toBe(400)
      })
    })

    describe("rollback", () => {
      it("removes the customer group when the company insert fails", async () => {
        const container = getContainer()
        const companies = container.resolve<CompanyService>("company")
        jest
          .spyOn(companies, "createCompanies")
          .mockRejectedValueOnce(new Error("insert failed"))

        const response = await fail(
          api.post(
            "/admin/companies",
            { name: "Rollback Supply", email: "a@rollback.example" },
            { headers }
          )
        )
        const groups = await container
          .resolve<ICustomerModuleService>(Modules.CUSTOMER)
          .listCustomerGroups({ name: "Rollback Supply" })

        expect(response.status).toBe(500)
        expect(groups).toEqual([])
      })

      it("restores everything when the delete fails at the last step", async () => {
        const container = getContainer()
        const companies = container.resolve<CompanyService>("company")
        const customers = container.resolve<ICustomerModuleService>(
          Modules.CUSTOMER
        )
        const company = await createCompany()
        const customer = await customers.createCustomers({
          email: "rollback@northwind.example",
        })
        const employee = await companies.createEmployees({
          company_id: company.id,
          customer_id: customer.id,
          role: "owner",
        })
        await companies.createCompanyAddresses({
          company_id: company.id,
          type: "billing",
        })
        jest
          .spyOn(companies, "softDeleteCompanies")
          .mockRejectedValueOnce(new Error("delete failed"))

        await fail(api.delete(`/admin/companies/${company.id}`, { headers }))

        expect((await companies.retrieveEmployee(employee.id)).status).toBe(
          "active"
        )
        expect(
          await companies.listCompanyAddresses({ company_id: company.id })
        ).toHaveLength(1)
        expect((await customerGroup(company.customer_group_id))?.deleted_at).toBeNull()
        expect(emitted).not.toContain("company.deleted")
      })
    })

    describe("GET /admin/companies", () => {
      it("searches, filters by status, and pages", async () => {
        await createCompany({ name: "Northwind Supply" })
        await createCompany({
          name: "Contoso Tools",
          email: "buying@contoso.example",
          status: "pending",
        })
        await createCompany({ name: "Fabrikam", email: "hi@northwind.example" })

        const search = await api.get("/admin/companies?q=northwind", {
          headers,
        })
        const pending = await api.get("/admin/companies?status=pending", {
          headers,
        })
        const paged = await api.get("/admin/companies?limit=1&offset=1", {
          headers,
        })

        expect(search.data.count).toBe(2)
        expect(pending.data.companies.map((c: { name: string }) => c.name)).toEqual(
          ["Contoso Tools"]
        )
        expect(paged.data).toEqual(
          expect.objectContaining({ count: 3, limit: 1, offset: 1 })
        )
        expect(paged.data.companies).toHaveLength(1)
      })
    })

    describe("GET /admin/companies/:id", () => {
      it("returns 404 for an unknown company", async () => {
        const response = await fail(
          api.get("/admin/companies/comp_missing", { headers })
        )

        expect(response.status).toBe(404)
      })
    })

    describe("POST /admin/companies/:id", () => {
      it("approves a pending company", async () => {
        const company = await createCompany({ status: "pending" })

        const response = await api.post(
          `/admin/companies/${company.id}`,
          { status: "active" },
          { headers }
        )

        expect(response.data.company.status).toBe("active")
        expect(emitted).toEqual(
          expect.arrayContaining(["company.updated", "company.approved"])
        )
      })

      it("rejects a status change that isn't allowed", async () => {
        const company = await createCompany()

        const response = await fail(
          api.post(
            `/admin/companies/${company.id}`,
            { status: "pending" },
            { headers }
          )
        )

        expect(response.status).toBe(400)
        expect(response.data.code).toBe("invalid_status_transition")
      })

      it("rejects a currency the store doesn't support", async () => {
        const company = await createCompany()

        const response = await fail(
          api.post(
            `/admin/companies/${company.id}`,
            { currency_code: "xyz" },
            { headers }
          )
        )

        expect(response.status).toBe(400)
      })

      it("renames the customer group and clears overrides", async () => {
        const company = await createCompany({
          settings_override: { "company.default_role": "viewer" },
        })

        const response = await api.post(
          `/admin/companies/${company.id}`,
          { name: "Northwind Wholesale", settings_override: null },
          { headers }
        )

        expect(response.data.company.settings_override).toBeNull()
        expect((await customerGroup(company.customer_group_id))?.name).toBe(
          "Northwind Wholesale"
        )
        expect(emitted).not.toContain("company.approved")
      })
    })

    describe("DELETE /admin/companies/:id", () => {
      it("cleans up the company and keeps customers and orders", async () => {
        const container = getContainer()
        const customers = container.resolve<ICustomerModuleService>(
          Modules.CUSTOMER
        )
        const orders = container.resolve<IOrderModuleService>(Modules.ORDER)
        const companies = container.resolve<CompanyService>("company")
        const link = container.resolve(ContainerRegistrationKeys.LINK)

        const company = await createCompany()
        const customer = await customers.createCustomers({
          email: "jordan@northwind.example",
        })
        const employee = await companies.createEmployees({
          company_id: company.id,
          customer_id: customer.id,
          role: "owner",
        })
        await companies.createCompanyAddresses({
          company_id: company.id,
          type: "billing",
        })
        const order = await orders.createOrders({ currency_code: "usd" })
        await link.create({
          company: { company_id: company.id },
          [Modules.ORDER]: { order_id: order.id },
        })

        const response = await api.delete(`/admin/companies/${company.id}`, {
          headers,
        })

        expect(response.data).toEqual({
          id: company.id,
          object: "company",
          deleted: true,
        })
        expect(
          (await fail(api.get(`/admin/companies/${company.id}`, { headers })))
            .status
        ).toBe(404)
        expect((await companies.retrieveEmployee(employee.id)).status).toBe(
          "removed"
        )
        expect(
          await companies.listCompanyAddresses({ company_id: company.id })
        ).toEqual([])
        expect((await customerGroup(company.customer_group_id))?.deleted_at).toBeTruthy()
        expect((await customers.retrieveCustomer(customer.id)).id).toBe(
          customer.id
        )

        // The link row stays for history. Reads through the link skip the
        // soft-deleted company, so check the link itself.
        const links = await link.list({
          company: { company_id: company.id },
          [Modules.ORDER]: { order_id: order.id },
        })

        expect(links).toEqual(
          expect.arrayContaining([expect.objectContaining({ order_id: order.id })])
        )
        expect(emitted).toEqual(
          expect.arrayContaining(["employee.removed", "company.deleted"])
        )
      })
    })
  },
})
