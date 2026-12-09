import type {
  ICustomerModuleService,
  IEventBusModuleService,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(60 * 1000)

type Employee = {
  id: string
  role: string
  status: string
  customer: { email: string }
}
type ErrorResponse = { status: number; data: { code?: string; message: string } }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>
    let emitted: string[]
    let customers: ICustomerModuleService
    let customerCount = 0

    beforeEach(async () => {
      const container = getContainer()
      headers = await createAdminHeaders(container)
      customers = container.resolve<ICustomerModuleService>(Modules.CUSTOMER)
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

    const createCompany = async (
      name: string,
      body: Record<string, unknown> = {}
    ): Promise<{ id: string; customer_group_id: string }> => {
      const response = await api.post(
        "/admin/companies",
        { name, email: `buying@${name.replace(/\W/g, "").toLowerCase()}.example`, ...body },
        { headers }
      )
      return response.data.company
    }

    const createCustomer = () =>
      customers.createCustomers({
        email: `buyer-${++customerCount}@example.test`,
      })

    const addEmployee = async (
      companyId: string,
      body: Record<string, unknown>
    ): Promise<Employee> => {
      const response = await api.post(
        `/admin/companies/${companyId}/employees`,
        body,
        { headers }
      )
      return response.data.employee
    }

    const groupIds = async (customerId: string) => {
      const [customer] = await customers.listCustomers(
        { id: customerId },
        { relations: ["groups"] }
      )
      return (customer?.groups ?? []).map((group) => group.id)
    }

    describe("POST /admin/companies/:id/employees", () => {
      it("adds a customer with the default role and joins the group", async () => {
        const company = await createCompany("Northwind")
        const customer = await createCustomer()

        const response = await api.post(
          `/admin/companies/${company.id}/employees`,
          { customer_id: customer.id },
          { headers }
        )

        expect(response.status).toBe(201)
        expect(response.data.employee).toEqual(
          expect.objectContaining({
            customer_id: customer.id,
            role: "buyer",
            status: "active",
            customer: expect.objectContaining({ email: customer.email }),
          })
        )
        expect(await groupIds(customer.id)).toEqual([company.customer_group_id])
        expect(emitted).toContain("employee.created")
      })

      it("uses the company's default role override", async () => {
        const company = await createCompany("Northwind", {
          settings_override: { "company.default_role": "viewer" },
        })
        const customer = await createCustomer()

        const employee = await addEmployee(company.id, {
          customer_id: customer.id,
        })

        expect(employee.role).toBe("viewer")
      })

      it("rejects a customer already in a company", async () => {
        const first = await createCompany("Northwind")
        const second = await createCompany("Contoso")
        const customer = await createCustomer()
        await addEmployee(first.id, { customer_id: customer.id })

        const response = await fail(
          api.post(
            `/admin/companies/${second.id}/employees`,
            { customer_id: customer.id },
            { headers }
          )
        )

        expect(response.status).toBe(400)
        expect(response.data.code).toBe("already_in_company")
      })

      it("returns 404 for an unknown customer or company", async () => {
        const company = await createCompany("Northwind")
        const customer = await createCustomer()

        const unknownCustomer = await fail(
          api.post(
            `/admin/companies/${company.id}/employees`,
            { customer_id: "cus_missing" },
            { headers }
          )
        )
        const unknownCompany = await fail(
          api.post(
            "/admin/companies/comp_missing/employees",
            { customer_id: customer.id },
            { headers }
          )
        )

        expect(unknownCustomer.status).toBe(404)
        expect(unknownCompany.status).toBe(404)
      })

      it("rolls the employee back when joining the group fails", async () => {
        const company = await createCompany("Northwind")
        const customer = await createCustomer()
        jest
          .spyOn(customers, "addCustomerToGroup")
          .mockRejectedValueOnce(new Error("group failed"))

        await fail(addEmployee(company.id, { customer_id: customer.id }))

        const list = await api.get(`/admin/companies/${company.id}/employees`, {
          headers,
        })

        expect(list.data.employees).toEqual([])
      })
    })

    describe("changing and removing employees", () => {
      let companyId: string
      let owner: Employee
      let buyer: Employee
      let buyerCustomerId: string

      beforeEach(async () => {
        const company = await createCompany("Northwind")
        companyId = company.id
        owner = await addEmployee(companyId, {
          customer_id: (await createCustomer()).id,
          role: "owner",
        })
        const buyerCustomer = await createCustomer()
        buyerCustomerId = buyerCustomer.id
        buyer = await addEmployee(companyId, { customer_id: buyerCustomer.id })
      })

      const employeePath = (id: string, company = companyId) =>
        `/admin/companies/${company}/employees/${id}`

      it("changes a role", async () => {
        const response = await api.post(
          employeePath(buyer.id),
          { role: "admin" },
          { headers }
        )

        expect(response.data.employee.role).toBe("admin")
        expect(emitted).toContain("employee.updated")
      })

      it("keeps the last owner", async () => {
        const demote = await fail(
          api.post(employeePath(owner.id), { role: "admin" }, { headers })
        )
        const remove = await fail(
          api.delete(employeePath(owner.id), { headers })
        )

        expect([demote.status, demote.data.code]).toEqual([400, "last_owner"])
        expect([remove.status, remove.data.code]).toEqual([400, "last_owner"])
      })

      it("removes an employee, hides them, and takes them out of the group", async () => {
        const response = await api.delete(employeePath(buyer.id), { headers })
        const active = await api.get(`/admin/companies/${companyId}/employees`, {
          headers,
        })
        const removed = await api.get(
          `/admin/companies/${companyId}/employees?status=removed`,
          { headers }
        )

        expect(response.data).toEqual({
          id: buyer.id,
          object: "employee",
          deleted: true,
        })
        expect(active.data.employees.map((e: Employee) => e.id)).toEqual([
          owner.id,
        ])
        expect(removed.data.employees.map((e: Employee) => e.id)).toEqual([
          buyer.id,
        ])
        expect(await groupIds(buyerCustomerId)).toEqual([])
        expect(emitted).toContain("employee.removed")
        expect(
          (await fail(api.delete(employeePath(buyer.id), { headers }))).status
        ).toBe(404)
      })

      it("hides another company's employee", async () => {
        const other = await createCompany("Contoso")

        const response = await fail(
          api.post(
            employeePath(buyer.id, other.id),
            { role: "admin" },
            { headers }
          )
        )

        expect(response.status).toBe(404)
      })

      it("lets only one of two owners remove the other at the same time", async () => {
        const secondOwner = await addEmployee(companyId, {
          customer_id: (await createCustomer()).id,
          role: "owner",
        })

        const results = await Promise.allSettled([
          api.delete(employeePath(owner.id), { headers }),
          api.delete(employeePath(secondOwner.id), { headers }),
        ])
        const owners = await api.get(
          `/admin/companies/${companyId}/employees?role=owner`,
          { headers }
        )

        expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1)
        expect(owners.data.employees).toHaveLength(1)
      })

      it("removes the employee when the customer is deleted", async () => {
        await api.delete(`/admin/customers/${buyerCustomerId}`, { headers })

        const removed = await api.get(
          `/admin/companies/${companyId}/employees?status=removed`,
          { headers }
        )

        expect(removed.data.employees.map((e: Employee) => e.id)).toEqual([
          buyer.id,
        ])
      })
    })
  },
})
