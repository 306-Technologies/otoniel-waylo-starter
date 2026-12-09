import type { IEventBusModuleService } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import reconcileOrderCompanies from "@waylo-commerce/company/jobs/reconcile-order-companies"
import { createAdminHeaders } from "../helpers/admin-headers"
import {
  checkout,
  createCart,
  createCheckoutFixture,
} from "../helpers/checkout-fixture"
import { signUpCustomer } from "../helpers/customer-auth"

jest.setTimeout(60 * 1000)

type Fixture = Awaited<ReturnType<typeof createCheckoutFixture>>
type ErrorResponse = { status: number; data: { code?: string; message: string } }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let fixture: Fixture
    let adminHeaders: Record<string, string>
    let emailCount = 0

    beforeEach(async () => {
      fixture = await createCheckoutFixture(getContainer())
      adminHeaders = await createAdminHeaders(getContainer())
    })

    const guestHeaders = () => ({
      "x-publishable-api-key": fixture.publishableKey,
    })

    const createCompany = async (name: string) => {
      const response = await api.post(
        "/admin/companies",
        {
          name,
          email: `buying@${name.replace(/\W/g, "").toLowerCase()}.example`,
        },
        { headers: adminHeaders }
      )
      return response.data.company.id as string
    }

    const member = async (companyId: string, role: string) => {
      const buyer = await signUpCustomer(
        api,
        fixture.publishableKey,
        `buyer-${++emailCount}@example.test`
      )
      const response = await api.post(
        `/admin/companies/${companyId}/employees`,
        { customer_id: buyer.customerId, role },
        { headers: adminHeaders }
      )
      return { ...buyer, employeeId: response.data.employee.id as string }
    }

    const cartCompany = async (cartId: string) => {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "cart",
        fields: ["id", "company.id"],
        filters: { id: cartId },
      })
      return data[0]?.company?.id ?? null
    }

    const orderCompanyIds = async (orderId: string) => {
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "company",
        fields: ["id", "orders.id"],
      })
      return data
        .filter((company) =>
          (company.orders ?? []).some((order) => order?.id === orderId)
        )
        .map((company) => company.id)
    }

    // The order.placed subscriber runs after the response, so poll briefly.
    const waitForOrderCompany = async (orderId: string) => {
      for (let attempt = 0; attempt < 30; attempt++) {
        const ids = await orderCompanyIds(orderId)
        if (ids.length) {
          return ids
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      return []
    }

    // Checkout either fails with an HTTP error or returns type "cart" with
    // the error. Normalise both to the error code.
    const checkoutFailure = async (
      cartId: string,
      headers: Record<string, string>
    ) => {
      try {
        const result = await checkout(api, cartId, headers)
        if (result.type === "order") {
          throw new Error("expected checkout to fail")
        }
        return result.error.code ?? result.error.message
      } catch (error) {
        const response = (error as { response?: ErrorResponse }).response
        if (!response) {
          throw error
        }
        return response.data.code ?? response.data.message
      }
    }

    describe("carts", () => {
      it("links a buyer's cart to their company and ignores client input", async () => {
        const companyId = await createCompany("Northwind")
        const other = await createCompany("Contoso")
        const buyer = await member(companyId, "buyer")

        const cartId = await createCart(api, fixture, buyer.headers, {
          metadata: { company_id: other },
        })

        expect(await cartCompany(cartId)).toBe(companyId)
      })

      it("returns only the company's id and name on the store cart", async () => {
        const companyId = await createCompany("Northwind")
        const buyer = await member(companyId, "buyer")
        const cartId = await createCart(api, fixture, buyer.headers)

        const response = await api.get(
          `/store/carts/${cartId}?fields=+company.id,+company.name,+company.email,+company.tax_id`,
          { headers: buyer.headers }
        )

        expect(response.data.cart.company).toEqual({
          id: companyId,
          name: "Northwind",
        })
      })

      it("leaves guest carts and customers without a company unlinked", async () => {
        const solo = await signUpCustomer(
          api,
          fixture.publishableKey,
          "solo@example.test"
        )

        const guestCart = await createCart(api, fixture, guestHeaders())
        const soloCart = await createCart(api, fixture, solo.headers)

        expect(await cartCompany(guestCart)).toBeNull()
        expect(await cartCompany(soloCart)).toBeNull()
      })

      it("refuses to move a company cart to another company's buyer", async () => {
        const first = await member(await createCompany("Northwind"), "buyer")
        const outsider = await member(await createCompany("Contoso"), "buyer")
        const cartId = await createCart(api, fixture, first.headers)

        const response = await api
          .post(`/store/carts/${cartId}/customer`, {}, { headers: outsider.headers })
          .catch((error: { response: ErrorResponse }) => error.response)

        expect(response.status).toBe(400)
        expect(response.data.code).toBe("permission_denied")
      })
    })

    describe("checkout", () => {
      it("places the order and links it to the company", async () => {
        const companyId = await createCompany("Northwind")
        const buyer = await member(companyId, "buyer")
        const cartId = await createCart(api, fixture, buyer.headers)

        const result = await checkout(api, cartId, buyer.headers)

        expect(result.type).toBe("order")
        if (result.type === "order") {
          expect(await waitForOrderCompany(result.order.id)).toEqual([companyId])
        }
      })

      it("links an order from a guest cart claimed at sign-in", async () => {
        const companyId = await createCompany("Northwind")
        const buyer = await member(companyId, "buyer")
        const cartId = await createCart(api, fixture, guestHeaders())
        await api.post(`/store/carts/${cartId}/customer`, {}, {
          headers: buyer.headers,
        })

        const result = await checkout(api, cartId, buyer.headers)

        expect(result.type).toBe("order")
        if (result.type === "order") {
          expect(await waitForOrderCompany(result.order.id)).toEqual([companyId])
        }
      })

      it("blocks a viewer, who lacks the shop permission", async () => {
        const viewer = await member(await createCompany("Northwind"), "viewer")
        const cartId = await createCart(api, fixture, viewer.headers)

        expect(await checkoutFailure(cartId, viewer.headers)).toBe(
          "permission_denied"
        )
      })

      it("blocks a suspended company", async () => {
        const companyId = await createCompany("Northwind")
        const buyer = await member(companyId, "buyer")
        const cartId = await createCart(api, fixture, buyer.headers)
        await api.post(
          `/admin/companies/${companyId}`,
          { status: "suspended" },
          { headers: adminHeaders }
        )

        expect(await checkoutFailure(cartId, buyer.headers)).toBe(
          "company_not_active"
        )
      })

      it("blocks a buyer removed after making the cart", async () => {
        const companyId = await createCompany("Northwind")
        await member(companyId, "owner")
        const buyer = await member(companyId, "buyer")
        const cartId = await createCart(api, fixture, buyer.headers)
        await api.delete(
          `/admin/companies/${companyId}/employees/${buyer.employeeId}`,
          { headers: adminHeaders }
        )

        expect(await checkoutFailure(cartId, buyer.headers)).toBe(
          "permission_denied"
        )
      })

      it("lets a customer without a company check out as usual", async () => {
        const solo = await signUpCustomer(
          api,
          fixture.publishableKey,
          "solo-checkout@example.test"
        )
        const cartId = await createCart(api, fixture, solo.headers)

        const result = await checkout(api, cartId, solo.headers)

        expect(result.type).toBe("order")
      })
    })

    describe("order links", () => {
      let companyId: string
      let orderId: string

      beforeEach(async () => {
        companyId = await createCompany("Northwind")
        const buyer = await member(companyId, "buyer")
        const cartId = await createCart(api, fixture, buyer.headers)
        const result = await checkout(api, cartId, buyer.headers)
        if (result.type !== "order") {
          throw new Error("checkout failed in setup")
        }
        orderId = result.order.id
        await waitForOrderCompany(orderId)
      })

      it("stays linked once when order.placed is handled twice", async () => {
        await getContainer()
          .resolve<IEventBusModuleService>(Modules.EVENT_BUS)
          .emit({ name: "order.placed", data: { id: orderId } })
        await new Promise((resolve) => setTimeout(resolve, 500))

        expect(await orderCompanyIds(orderId)).toEqual([companyId])
      })

      it("relinks an order the subscriber missed", async () => {
        const link = getContainer().resolve(ContainerRegistrationKeys.LINK)
        await link.dismiss({
          company: { company_id: companyId },
          [Modules.ORDER]: { order_id: orderId },
        })
        expect(await orderCompanyIds(orderId)).toEqual([])

        await reconcileOrderCompanies(getContainer())

        expect(await orderCompanyIds(orderId)).toEqual([companyId])
      })
    })
  },
})
