import type {
  ICartModuleService,
  ICustomerModuleService,
  IOrderModuleService,
} from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"

jest.setTimeout(60 * 1000)

// The api doesn't import plugin implementation, so the company service is
// typed here with only what the test calls.
type CompanyService = {
  createCompanies: (data: {
    name: string
    email: string
    currency_code: string
    customer_group_id: string
  }) => Promise<{ id: string }>
  createEmployees: (data: {
    company_id: string
    customer_id: string
    role: "owner" | "admin" | "buyer" | "viewer"
  }) => Promise<{ id: string }>
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ getContainer }) => {
    describe("company plugin links", () => {
      it("resolves customers, customer groups, carts, and orders from a company", async () => {
        const container = getContainer()
        const customers = container.resolve<ICustomerModuleService>(
          Modules.CUSTOMER
        )
        const carts = container.resolve<ICartModuleService>(Modules.CART)
        const orders = container.resolve<IOrderModuleService>(Modules.ORDER)
        const companies = container.resolve<CompanyService>("company")
        const link = container.resolve(ContainerRegistrationKeys.LINK)
        const query = container.resolve(ContainerRegistrationKeys.QUERY)

        const group = await customers.createCustomerGroups({
          name: "Northwind Supply",
        })
        const customer = await customers.createCustomers({
          email: "jordan@northwind.example",
        })
        const company = await companies.createCompanies({
          name: "Northwind Supply",
          email: "purchasing@northwind.example",
          currency_code: "usd",
          customer_group_id: group.id,
        })
        const employee = await companies.createEmployees({
          company_id: company.id,
          customer_id: customer.id,
          role: "owner",
        })
        const cart = await carts.createCarts({ currency_code: "usd" })
        const order = await orders.createOrders({ currency_code: "usd" })

        await link.create([
          {
            company: { company_id: company.id },
            [Modules.CART]: { cart_id: cart.id },
          },
          {
            company: { company_id: company.id },
            [Modules.ORDER]: { order_id: order.id },
          },
        ])

        const {
          data: [graph],
        } = await query.graph({
          entity: "company",
          fields: [
            "id",
            "customer_group.name",
            "employees.id",
            "employees.customer.email",
            "carts.id",
            "orders.id",
          ],
          filters: { id: company.id },
        })

        expect(graph).toEqual(
          expect.objectContaining({
            customer_group: expect.objectContaining({ name: "Northwind Supply" }),
            employees: [
              expect.objectContaining({
                id: employee.id,
                customer: expect.objectContaining({
                  email: "jordan@northwind.example",
                }),
              }),
            ],
            carts: [expect.objectContaining({ id: cart.id })],
            orders: [expect.objectContaining({ id: order.id })],
          })
        )
      })
    })
  },
})
