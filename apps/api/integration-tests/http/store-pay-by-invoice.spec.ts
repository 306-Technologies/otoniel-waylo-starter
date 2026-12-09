import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import {
  checkout,
  createCart,
  createCheckoutFixture,
} from "../helpers/checkout-fixture"
import { signUpCustomer } from "../helpers/customer-auth"

jest.setTimeout(60 * 1000)

const INVOICE = "pp_invoice_waylo-pay"

type Fixture = Awaited<ReturnType<typeof createCheckoutFixture>>
type ErrorResponse = { status: number; data: { code?: string; message: string } }
type AdminOrder = {
  id: string
  payment_status: string
  metadata: Record<string, unknown> | null
  payment_collections: {
    payments: { id: string; provider_id: string; captured_at: string | null }[]
  }[]
}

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

    const customer = () =>
      signUpCustomer(
        api,
        fixture.publishableKey,
        `invoice-buyer-${++emailCount}@example.test`
      )

    const companyBuyer = async (
      credit: { status: "active" | "on_hold" } | null
    ) => {
      const company = await api.post(
        "/admin/companies",
        {
          name: `Northwind ${emailCount}`,
          email: `buying${emailCount}@northwind.example`,
          currency_code: "usd",
        },
        { headers: adminHeaders }
      )
      const companyId: string = company.data.company.id
      const buyer = await customer()
      await api.post(
        `/admin/companies/${companyId}/employees`,
        { customer_id: buyer.customerId, role: "buyer" },
        { headers: adminHeaders }
      )
      if (credit) {
        await api.post(
          `/admin/companies/${companyId}/credit`,
          { ...credit, terms_days: 30, credit_limit: 1000 },
          { headers: adminHeaders }
        )
      }
      return buyer
    }

    const checkoutCode = async (
      cartId: string,
      headers: Record<string, string>
    ) => {
      try {
        const result = await checkout(api, cartId, headers, INVOICE)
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

    const adminOrder = async (orderId: string): Promise<AdminOrder> => {
      const response = await api.get(
        `/admin/orders/${orderId}?fields=id,payment_status,metadata,payment_collections.payments.id,payment_collections.payments.provider_id,payment_collections.payments.captured_at`,
        { headers: adminHeaders }
      )
      return response.data.order
    }

    describe("checkout", () => {
      it("places an unpaid order with its PO number for a company with active net terms", async () => {
        const buyer = await companyBuyer({ status: "active" })
        const cartId = await createCart(api, fixture, buyer.headers, {
          metadata: { po_number: "PO-4471" },
        })

        const result = await checkout(api, cartId, buyer.headers, INVOICE)
        if (result.type !== "order") {
          throw new Error(result.error.message)
        }

        const order = await adminOrder(result.order.id)
        const [payment] = order.payment_collections[0].payments
        expect(order.payment_status).toBe("authorized")
        expect(payment).toMatchObject({ provider_id: INVOICE, captured_at: null })
        expect(order.metadata).toMatchObject({ po_number: "PO-4471" })
      })

      it("refuses customers without a company", async () => {
        const buyer = await customer()
        const cartId = await createCart(api, fixture, buyer.headers)

        expect(await checkoutCode(cartId, buyer.headers)).toBe("net_terms_required")
      })

      it("refuses companies without net terms or on hold", async () => {
        for (const credit of [null, { status: "on_hold" as const }]) {
          const buyer = await companyBuyer(credit)
          const cartId = await createCart(api, fixture, buyer.headers)

          expect(await checkoutCode(cartId, buyer.headers)).toBe("net_terms_required")
        }
      })

      it("still lets a company without net terms pay another way", async () => {
        const buyer = await companyBuyer(null)
        const cartId = await createCart(api, fixture, buyer.headers)

        const result = await checkout(api, cartId, buyer.headers)

        expect(result.type).toBe("order")
      })
    })

    it("marks the order paid when the merchant captures the payment", async () => {
      const buyer = await companyBuyer({ status: "active" })
      const cartId = await createCart(api, fixture, buyer.headers)
      const result = await checkout(api, cartId, buyer.headers, INVOICE)
      if (result.type !== "order") {
        throw new Error(result.error.message)
      }
      const before = await adminOrder(result.order.id)
      const [payment] = before.payment_collections[0].payments

      await api.post(`/admin/payments/${payment.id}/capture`, {}, { headers: adminHeaders })

      expect((await adminOrder(result.order.id)).payment_status).toBe("captured")
    })

    describe("GET /store/companies/me/credit", () => {
      it("returns the company's terms without the limit, or null", async () => {
        const withTerms = await companyBuyer({ status: "active" })
        const withoutTerms = await companyBuyer(null)

        const terms = await api.get("/store/companies/me/credit", {
          headers: withTerms.headers,
        })
        const none = await api.get("/store/companies/me/credit", {
          headers: withoutTerms.headers,
        })

        expect(terms.data).toEqual({
          company_credit: { status: "active", terms_days: 30 },
        })
        expect(none.data).toEqual({ company_credit: null })
      })

      it("is 404 for a customer without a company", async () => {
        const buyer = await customer()

        const response = await api
          .get("/store/companies/me/credit", { headers: buyer.headers })
          .catch((error: { response: ErrorResponse }) => error.response)

        expect(response.status).toBe(404)
      })
    })
  },
})
