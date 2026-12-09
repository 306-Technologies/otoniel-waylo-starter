import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import {
  checkout,
  createCart,
  createCheckoutFixture,
} from "../helpers/checkout-fixture"
import { signUpCustomer } from "../helpers/customer-auth"

jest.setTimeout(60 * 1000)

type Fixture = Awaited<ReturnType<typeof createCheckoutFixture>>
type ErrorResponse = { status: number; data: { code?: string } }
type CompanyOrder = {
  id: string
  po_number: string | null
  item_count: number
  fulfillment_status: string
  placed_by: { id: string } | null
}

const fail = async (request: Promise<unknown>): Promise<ErrorResponse> => {
  try {
    await request
  } catch (error) {
    const response = (error as { response?: ErrorResponse }).response
    if (response) {
      return response
    }
    throw error
  }
  throw new Error("expected the request to fail")
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    const path = "/store/companies/me/orders"
    let fixture: Fixture
    let adminHeaders: Record<string, string>
    let emailCount = 0

    beforeEach(async () => {
      fixture = await createCheckoutFixture(getContainer())
      adminHeaders = await createAdminHeaders(getContainer())
    })

    const createCompany = async (name: string) => {
      const response = await api.post(
        "/admin/companies",
        { name, email: `buying@${name.toLowerCase()}.example` },
        { headers: adminHeaders }
      )
      return response.data.company.id as string
    }

    const member = async (companyId: string, role: string) => {
      const buyer = await signUpCustomer(
        api,
        fixture.publishableKey,
        `orders-${++emailCount}@example.test`
      )
      await api.post(
        `/admin/companies/${companyId}/employees`,
        { customer_id: buyer.customerId, role },
        { headers: adminHeaders }
      )
      return buyer
    }

    // The order.placed subscriber links the order after the response.
    const waitForCompanyLink = async (orderId: string) => {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      for (let attempt = 0; attempt < 30; attempt++) {
        const { data } = await query.graph({
          entity: "order",
          fields: ["id", "company.id"],
          filters: { id: orderId },
        })
        if (data[0]?.company?.id) {
          return
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      throw new Error(`order ${orderId} was not linked to a company`)
    }

    const placeOrder = async (
      headers: Record<string, string>,
      metadata: Record<string, string> = {}
    ) => {
      const cartId = await createCart(api, fixture, headers, { metadata })
      const result = await checkout(api, cartId, headers)
      if (result.type !== "order") {
        throw new Error("checkout failed")
      }
      await waitForCompanyLink(result.order.id)
      return result.order.id
    }

    it("lists every order in the company with who placed it", async () => {
      const companyId = await createCompany("Northwind")
      const admin = await member(companyId, "admin")
      const buyer = await member(companyId, "buyer")
      const outsider = await member(await createCompany("Contoso"), "buyer")

      const buyerOrder = await placeOrder(buyer.headers, {
        po_number: "PO-1",
      })
      const adminOrder = await placeOrder(admin.headers)
      await placeOrder(outsider.headers)

      const response: {
        status: number
        data: { orders: CompanyOrder[]; count: number }
      } = await api.get(path, { headers: admin.headers })

      expect(response.status).toBe(200)
      expect(response.data.count).toBe(2)
      expect(response.data.orders.map((order) => order.id)).toEqual([
        adminOrder,
        buyerOrder,
      ])
      expect(response.data.orders[1]).toMatchObject({
        po_number: "PO-1",
        item_count: 1,
        fulfillment_status: "not_fulfilled",
        placed_by: { id: buyer.customerId },
      })

      const filtered: { data: { orders: CompanyOrder[] } } = await api.get(
        `${path}?customer_id=${buyer.customerId}`,
        { headers: admin.headers }
      )
      expect(filtered.data.orders.map((order) => order.id)).toEqual([
        buyerOrder,
      ])
    })

    it("forbids a buyer without view_company_orders", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")

      const response = await fail(api.get(path, { headers: buyer.headers }))

      expect([response.status, response.data.code]).toEqual([
        403,
        "permission_denied",
      ])
    })

    it("returns 404 to a customer with no company", async () => {
      const { headers } = await signUpCustomer(
        api,
        fixture.publishableKey,
        "solo-orders@example.test"
      )

      const response = await fail(api.get(path, { headers }))

      expect(response.status).toBe(404)
    })
  },
})
