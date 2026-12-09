import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { seedAccessRolesWorkflow } from "@waylo-commerce/access-control/workflows"
import reconcileNetTermsSettlement from "@waylo-commerce/company/jobs/reconcile-net-terms-settlement"
import { COMPANY_MODULE } from "@waylo-commerce/company/modules/company"
import { createAdminHeaders } from "../helpers/admin-headers"
import {
  checkout,
  createCart,
  createCheckoutFixture,
} from "../helpers/checkout-fixture"
import { signUpCustomer } from "../helpers/customer-auth"

jest.setTimeout(90 * 1000)

const INVOICE = "pp_invoice_waylo-pay"
const DAY_MS = 24 * 60 * 60 * 1000

type Fixture = Awaited<ReturnType<typeof createCheckoutFixture>>
type ErrorResponse = { status: number; data: { code?: string; message: string } }
type Invoice = {
  order_id: string
  total: number
  outstanding: number
  placed_at: string
  due_at: string
  overdue: boolean
}
type Balance = {
  currency_code: string | null
  credit_limit: number | null
  open_balance: number
  credit_left: number | null
  overdue: boolean
  invoices: Invoice[]
}
type NetTermsOrders = {
  listNetTermsOrders: (
    filters: { order_id?: string; company_id?: string },
    config?: { select?: string[] }
  ) => Promise<
    { id: string; order_id: string; due_at: Date; settled_at: Date | null }[]
  >
  updateNetTermsOrders: (data: {
    id: string
    due_at?: Date
    settled_at?: Date | null
  }) => Promise<unknown>
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let fixture: Fixture
    let adminHeaders: Record<string, string>
    let companyId: string
    let buyerHeaders: Record<string, string>
    let emailCount = 0

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response
      )

    const setCredit = (body: Record<string, unknown>) =>
      api.post(
        `/admin/companies/${companyId}/credit`,
        { status: "active", terms_days: 30, ...body },
        { headers: adminHeaders }
      )

    beforeEach(async () => {
      const container = getContainer()
      fixture = await createCheckoutFixture(container)
      adminHeaders = await createAdminHeaders(container)

      const company = await api.post(
        "/admin/companies",
        {
          name: `Northwind ${++emailCount}`,
          email: `buying${emailCount}@northwind.example`,
          currency_code: "usd",
        },
        { headers: adminHeaders }
      )
      companyId = company.data.company.id
      const buyer = await signUpCustomer(
        api,
        fixture.publishableKey,
        `net-terms-${emailCount}@example.test`
      )
      await api.post(
        `/admin/companies/${companyId}/employees`,
        { customer_id: buyer.customerId, role: "buyer" },
        { headers: adminHeaders }
      )
      buyerHeaders = buyer.headers
      await setCredit({ credit_limit: 25 })
    })

    const netTermsOrders = () =>
      getContainer().resolve<NetTermsOrders>(COMPANY_MODULE)

    // The order.placed subscriber runs after the response, so poll briefly.
    const waitForRecord = async (orderId: string) => {
      for (let attempt = 0; attempt < 30; attempt++) {
        const [row] = await netTermsOrders().listNetTermsOrders(
          { order_id: orderId },
          { select: ["id", "order_id", "due_at"] }
        )
        if (row) {
          return row
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      throw new Error(`order ${orderId} was not recorded`)
    }

    // Each cart holds one item at 10 USD.
    const placeInvoiceOrder = async () => {
      const cartId = await createCart(api, fixture, buyerHeaders)
      const result = await checkout(api, cartId, buyerHeaders, INVOICE)
      if (result.type !== "order") {
        throw new Error(result.error.message)
      }
      await waitForRecord(result.order.id)
      return result.order.id
    }

    const checkoutCode = async () => {
      const cartId = await createCart(api, fixture, buyerHeaders)
      try {
        const result = await checkout(api, cartId, buyerHeaders, INVOICE)
        if (result.type === "order") {
          return "order"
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

    const balance = async (): Promise<Balance> =>
      (
        await api.get(`/admin/companies/${companyId}/credit/balance`, {
          headers: adminHeaders,
        })
      ).data.credit_balance

    const paymentId = async (orderId: string): Promise<string> => {
      const response = await api.get(
        `/admin/orders/${orderId}?fields=id,payment_collections.payments.id`,
        { headers: adminHeaders }
      )
      return response.data.order.payment_collections[0].payments[0].id
    }

    const capture = async (orderId: string, amount?: number) =>
      api.post(
        `/admin/payments/${await paymentId(orderId)}/capture`,
        amount === undefined ? {} : { amount },
        { headers: adminHeaders }
      )

    const settledAt = async (orderId: string) =>
      (
        await netTermsOrders().listNetTermsOrders(
          { order_id: orderId },
          { select: ["id", "settled_at"] }
        )
      )[0].settled_at

    const waitForSettled = async (orderId: string, settled: boolean) => {
      for (let attempt = 0; attempt < 30; attempt++) {
        if (((await settledAt(orderId)) !== null) === settled) {
          return
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      throw new Error(`order ${orderId} settled should be ${settled}`)
    }

    const makeOverdue = async (orderId: string) => {
      const row = await waitForRecord(orderId)
      await netTermsOrders().updateNetTermsOrders({
        id: row.id,
        due_at: new Date(Date.now() - DAY_MS),
      })
    }

    describe("due dates", () => {
      it("fixes the due date at placement and keeps it when the terms change", async () => {
        const orderId = await placeInvoiceOrder()
        const [invoice] = (await balance()).invoices

        expect(invoice.order_id).toBe(orderId)
        expect(
          new Date(invoice.due_at).getTime() -
            new Date(invoice.placed_at).getTime()
        ).toBe(30 * DAY_MS)

        await setCredit({ terms_days: 60 })

        expect((await balance()).invoices[0].due_at).toBe(invoice.due_at)
      })

      it("records nothing for orders paid another way", async () => {
        const cartId = await createCart(api, fixture, buyerHeaders)
        const result = await checkout(api, cartId, buyerHeaders)
        expect(result.type).toBe("order")
        await new Promise((resolve) => setTimeout(resolve, 500))

        expect(
          await netTermsOrders().listNetTermsOrders({ company_id: companyId })
        ).toHaveLength(0)
      })
    })

    describe("balance", () => {
      it("shows the open balance, credit left and outstanding invoices", async () => {
        const first = await placeInvoiceOrder()
        const second = await placeInvoiceOrder()

        const result = await balance()

        expect(result).toMatchObject({
          currency_code: "usd",
          credit_limit: 25,
          open_balance: 20,
          credit_left: 5,
          overdue: false,
        })
        expect(result.invoices.map((invoice) => invoice.order_id).sort()).toEqual(
          [first, second].sort()
        )
        expect(result.invoices[0]).toMatchObject({ total: 10, outstanding: 10 })
      })

      it("drops by the captured amount straight away", async () => {
        const first = await placeInvoiceOrder()
        const second = await placeInvoiceOrder()

        await capture(first, 4)
        const partial = await balance()
        expect(partial.open_balance).toBe(16)
        expect(
          partial.invoices.find((invoice) => invoice.order_id === first)
        ).toMatchObject({ outstanding: 6 })

        await capture(second)
        const paid = await balance()
        expect(paid.open_balance).toBe(6)
        expect(paid.invoices.map((invoice) => invoice.order_id)).toEqual([first])
      })

      it("settles a paid order and keeps it settled after a refund", async () => {
        const orderId = await placeInvoiceOrder()

        await capture(orderId)
        await waitForSettled(orderId, true)
        expect((await balance()).open_balance).toBe(0)

        // Medusa adds a refund credit line, so the order's total drops by the
        // refund and nothing is owed again.
        await api.post(
          `/admin/payments/${await paymentId(orderId)}/refund`,
          { amount: 4 },
          { headers: adminHeaders }
        )
        await new Promise((resolve) => setTimeout(resolve, 500))
        expect(await settledAt(orderId)).not.toBeNull()
        expect((await balance()).open_balance).toBe(0)
      })

      it("puts an order that still owes back in the balance when the daily job runs", async () => {
        const orderId = await placeInvoiceOrder()
        const [row] = await netTermsOrders().listNetTermsOrders(
          { order_id: orderId },
          { select: ["id"] }
        )
        await netTermsOrders().updateNetTermsOrders({
          id: row.id,
          settled_at: new Date(),
        })
        expect((await balance()).open_balance).toBe(0)

        await reconcileNetTermsSettlement(getContainer())

        expect(await settledAt(orderId)).toBeNull()
        expect((await balance()).open_balance).toBe(10)
      })

      it("reopens a paid order when an edit adds to what it owes", async () => {
        const orderId = await placeInvoiceOrder()
        await capture(orderId)
        await waitForSettled(orderId, true)

        const edit = await api.post(
          "/admin/order-edits",
          { order_id: orderId },
          { headers: adminHeaders }
        )
        const editId: string = edit.data.order_change.id
        await api.post(
          `/admin/order-edits/${orderId}/items`,
          { items: [{ variant_id: fixture.variantId, quantity: 1 }] },
          { headers: adminHeaders }
        )
        await api.post(`/admin/order-edits/${orderId}/request`, {}, {
          headers: adminHeaders,
        })
        await api.post(`/admin/order-edits/${orderId}/confirm`, {}, {
          headers: adminHeaders,
        })
        expect(editId).toBeTruthy()

        await waitForSettled(orderId, false)
        expect((await balance()).open_balance).toBe(10)
      })

      it("refuses to change the currency or remove net terms while invoices are unpaid", async () => {
        const orderId = await placeInvoiceOrder()

        const currency = await fail(
          setCredit({ credit_limit: 25, currency_code: "eur" })
        )
        const removal = await fail(
          api.delete(`/admin/companies/${companyId}/credit`, {
            headers: adminHeaders,
          })
        )

        expect([currency.status, currency.data.code]).toEqual([
          400,
          "net_terms_open_invoices",
        ])
        expect([removal.status, removal.data.code]).toEqual([
          400,
          "net_terms_open_invoices",
        ])

        await capture(orderId)
        const removed = await api.delete(`/admin/companies/${companyId}/credit`, {
          headers: adminHeaders,
        })
        expect(removed.data.deleted).toBe(true)
      })

      it("is null without net terms and 404 for an unknown company", async () => {
        await api.delete(`/admin/companies/${companyId}/credit`, {
          headers: adminHeaders,
        })

        expect(await balance()).toBeNull()
        expect(
          (
            await fail(
              api.get("/admin/companies/comp_missing/credit/balance", {
                headers: adminHeaders,
              })
            )
          ).status
        ).toBe(404)
      })
    })

    describe("checkout", () => {
      it("refuses an invoice order that would go over the limit", async () => {
        await placeInvoiceOrder()
        await placeInvoiceOrder()

        expect(await checkoutCode()).toBe("credit_limit_exceeded")
      })

      it("lets only one of two simultaneous orders through when the limit fits one", async () => {
        await setCredit({ credit_limit: 15 })
        const carts = await Promise.all([
          createCart(api, fixture, buyerHeaders),
          createCart(api, fixture, buyerHeaders),
        ])

        const results = await Promise.all(
          carts.map((cartId) =>
            checkout(api, cartId, buyerHeaders, INVOICE).catch(
              (error: { response?: ErrorResponse }) => ({
                type: "error" as const,
                code: error.response?.data.code,
              })
            )
          )
        )

        expect(results.filter((result) => result.type === "order")).toHaveLength(1)
        expect((await balance()).open_balance).toBe(10)
      })

      it("records the due date as part of checkout", async () => {
        const cartId = await createCart(api, fixture, buyerHeaders)
        const result = await checkout(api, cartId, buyerHeaders, INVOICE)
        if (result.type !== "order") {
          throw new Error(result.error.message)
        }

        expect(
          await netTermsOrders().listNetTermsOrders({ order_id: result.order.id })
        ).toHaveLength(1)
      })

      it("refuses invoice orders without a limit", async () => {
        await setCredit({ credit_limit: null })

        expect(await checkoutCode()).toBe("credit_limit_exceeded")
      })

      it("blocks while an order is overdue and lifts the block once it's paid", async () => {
        const orderId = await placeInvoiceOrder()
        await makeOverdue(orderId)

        expect((await balance()).overdue).toBe(true)
        expect(await checkoutCode()).toBe("net_terms_overdue")

        await capture(orderId, 4)
        expect(await checkoutCode()).toBe("net_terms_overdue")

        await capture(orderId, 6)
        expect((await balance()).overdue).toBe(false)
        expect(await checkoutCode()).toBe("order")
      })

      it("blocks a company on hold", async () => {
        await setCredit({ status: "on_hold" })

        expect(await checkoutCode()).toBe("net_terms_required")
      })
    })

    describe("access", () => {
      it("refuses staff without the Net terms permission", async () => {
        const container = getContainer()
        const superAdmin = adminHeaders
        const me = await api.get("/admin/access-control/me", {
          headers: superAdmin,
        })
        await seedAccessRolesWorkflow(container).run({
          input: { user_ids: [me.data.access.user_id] },
        })
        const role = await api.post(
          "/admin/access-control/roles",
          { name: "Company editor", permissions: ["companies:view", "companies:edit"] },
          { headers: superAdmin }
        )
        const staff = await createAdminHeaders(container)
        const staffMe = await api.get("/admin/access-control/me", {
          headers: staff,
        })
        await api.post(
          `/admin/access-control/users/${staffMe.data.access.user_id}/roles`,
          { role_ids: [role.data.access_role.id] },
          { headers: superAdmin }
        )

        const reads = await Promise.all(
          [
            `/admin/companies/${companyId}/credit`,
            `/admin/companies/${companyId}/credit/balance`,
          ].map((path) => fail(api.get(path, { headers: staff })))
        )
        const write = await fail(
          api.post(
            `/admin/companies/${companyId}/credit`,
            { status: "on_hold", terms_days: 30 },
            { headers: staff }
          )
        )

        expect(reads.map((response) => response.status)).toEqual([403, 403])
        expect(write.status).toBe(403)
        expect(
          (await api.get(`/admin/companies/${companyId}`, { headers: staff }))
            .status
        ).toBe(200)
      })
    })
  },
})
