import type {
  ICustomerModuleService,
  IOrderModuleService,
} from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(60 * 1000)

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>

    beforeEach(async () => {
      headers = await createAdminHeaders(getContainer())
    })

    const createCustomer = (email: string) =>
      getContainer()
        .resolve<ICustomerModuleService>(Modules.CUSTOMER)
        .createCustomers({ email })

    it("returns null for a customer without a company", async () => {
      const customer = await createCustomer("solo@example.test")

      const response = await api.get(`/admin/customers/${customer.id}/company`, {
        headers,
      })

      expect(response.data).toEqual({ company: null })
    })

    it("returns the company and role, and null once removed", async () => {
      const customer = await createCustomer("jordan@northwind.example")
      const {
        data: { company },
      } = await api.post(
        "/admin/companies",
        { name: "Northwind Supply", email: "purchasing@northwind.example" },
        { headers }
      )
      const {
        data: { employee },
      } = await api.post(
        `/admin/companies/${company.id}/employees`,
        { customer_id: customer.id, role: "admin" },
        { headers }
      )

      const linked = await api.get(`/admin/customers/${customer.id}/company`, {
        headers,
      })
      await api.delete(`/admin/companies/${company.id}/employees/${employee.id}`, {
        headers,
      })
      const removed = await api.get(`/admin/customers/${customer.id}/company`, {
        headers,
      })

      expect(linked.data.company).toEqual({
        company_id: company.id,
        company_name: "Northwind Supply",
        company_status: "active",
        employee_id: employee.id,
        role: "admin",
        status: "active",
        spending_limits: [],
      })
      expect(removed.data).toEqual({ company: null })
    })

    it("returns an order's company through Medusa's own order route", async () => {
      const {
        data: { company },
      } = await api.post(
        "/admin/companies",
        { name: "Northwind Supply", email: "purchasing@northwind.example" },
        { headers }
      )
      const order = await getContainer()
        .resolve<IOrderModuleService>(Modules.ORDER)
        .createOrders({ currency_code: "usd" })
      await getContainer()
        .resolve(ContainerRegistrationKeys.LINK)
        .create({
          company: { company_id: company.id },
          [Modules.ORDER]: { order_id: order.id },
        })

      const response = await api.get(
        `/admin/orders/${order.id}?fields=id,company.id,company.name`,
        { headers }
      )

      expect(response.data.order.company).toEqual({
        id: company.id,
        name: "Northwind Supply",
      })
    })

    it("requires an admin", async () => {
      const response = await api
        .get("/admin/customers/cus_any/company")
        .catch((error: { response: { status: number } }) => error.response)

      expect(response.status).toBe(401)
    })
  },
})
