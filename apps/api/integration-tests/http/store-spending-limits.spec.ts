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
        `spender-${++emailCount}@example.test`
      )
      const response = await api.post(
        `/admin/companies/${companyId}/employees`,
        { customer_id: buyer.customerId, role },
        { headers: adminHeaders }
      )
      return { ...buyer, employeeId: response.data.employee.id as string }
    }

    const setLimit = (
      companyId: string,
      employeeId: string,
      body: Record<string, unknown>
    ) =>
      api.post(
        `/admin/companies/${companyId}/employees/${employeeId}/spending-limits`,
        body,
        { headers: adminHeaders }
      )

    const spending = async (headers: Record<string, string>) => {
      const response = await api.get(
        "/store/companies/me/spending?currency_code=usd",
        { headers }
      )
      return response.data.spending
    }

    const failure = async (request: Promise<unknown>) => {
      try {
        await request
      } catch (error) {
        const response = (error as { response?: ErrorResponse }).response
        if (!response) {
          throw error
        }
        return { status: response.status, code: response.data.code }
      }
      throw new Error("expected the request to fail")
    }

    const checkoutResult = async (headers: Record<string, string>) => {
      const cartId = await createCart(api, fixture, headers)
      try {
        const result = await checkout(api, cartId, headers)
        return result.type === "order"
          ? { order_id: result.order.id }
          : { code: result.error.code ?? result.error.message }
      } catch (error) {
        const response = (error as { response?: ErrorResponse }).response
        if (!response) {
          throw error
        }
        return { code: response.data.code ?? response.data.message }
      }
    }

    describe("checkout", () => {
      it("refuses a buyer over their limit and frees spend on cancel", async () => {
        const companyId = await createCompany("Northwind")
        await api.post(
          `/admin/companies/${companyId}`,
          { settings_override: { "spending.over_limit_action": "block" } },
          { headers: adminHeaders }
        )
        const buyer = await member(companyId, "buyer")
        const set = await setLimit(companyId, buyer.employeeId, {
          amount: 15,
          currency_code: "USD",
        })

        expect(set.data.employee.spending_limits).toEqual([
          expect.objectContaining({
            amount: 15,
            currency_code: "usd",
            period: null,
          }),
        ])
        expect(await spending(buyer.headers)).toEqual(
          expect.objectContaining({
            limit: 15,
            spent: 0,
            remaining: 15,
            period: "monthly",
            over_limit_action: "block",
          })
        )

        const first = await checkoutResult(buyer.headers)
        expect(first.order_id).toBeDefined()
        expect(await spending(buyer.headers)).toEqual(
          expect.objectContaining({ spent: 10, remaining: 5 })
        )
        const adminSpending = await api.get(
          `/admin/companies/${companyId}/employees/${buyer.employeeId}/spending?currency_code=usd`,
          { headers: adminHeaders }
        )
        expect(adminSpending.data.spending).toEqual(
          expect.objectContaining({ limit: 15, spent: 10, remaining: 5 })
        )

        expect(await checkoutResult(buyer.headers)).toEqual({
          code: "spending_limit_exceeded",
        })

        await api.post(
          `/admin/orders/${first.order_id}/cancel`,
          {},
          { headers: adminHeaders }
        )
        expect(await spending(buyer.headers)).toEqual(
          expect.objectContaining({ spent: 0, remaining: 15 })
        )
        expect((await checkoutResult(buyer.headers)).order_id).toBeDefined()
      })

      it("passes a currency with no limit unless the company requires a match", async () => {
        const companyId = await createCompany("Contoso")
        const buyer = await member(companyId, "buyer")
        await setLimit(companyId, buyer.employeeId, {
          amount: 1,
          currency_code: "eur",
        })

        expect(await spending(buyer.headers)).toEqual(
          expect.objectContaining({ limit: null, remaining: null })
        )
        expect((await checkoutResult(buyer.headers)).order_id).toBeDefined()

        await api.post(
          `/admin/companies/${companyId}`,
          {
            settings_override: {
              "spending.require_limit_currency_match": true,
            },
          },
          { headers: adminHeaders }
        )
        expect(await checkoutResult(buyer.headers)).toEqual({
          code: "spending_limit_currency_mismatch",
        })
      })

      it("lets buyers without a limit check out", async () => {
        const companyId = await createCompany("Fabrikam")
        const buyer = await member(companyId, "buyer")

        expect((await checkoutResult(buyer.headers)).order_id).toBeDefined()
      })
    })

    describe("setting limits", () => {
      it("lets company admins set others' limits under the owner rules", async () => {
        const companyId = await createCompany("Tailspin")
        const owner = await member(companyId, "owner")
        const admin = await member(companyId, "admin")
        const buyer = await member(companyId, "buyer")
        const path = (employeeId: string) =>
          `/store/companies/me/employees/${employeeId}/spending-limits`

        const set = await api.post(
          path(buyer.employeeId),
          { amount: 250, currency_code: "usd", period: "weekly" },
          { headers: admin.headers }
        )
        expect(set.data.employee.spending_limits).toEqual([
          expect.objectContaining({ amount: 250, period: "weekly" }),
        ])

        expect(
          await failure(
            api.post(
              path(admin.employeeId),
              { amount: 1, currency_code: "usd" },
              { headers: admin.headers }
            )
          )
        ).toEqual({ status: 400, code: "self_modification" })
        expect(
          await failure(
            api.post(
              path(owner.employeeId),
              { amount: 1, currency_code: "usd" },
              { headers: admin.headers }
            )
          )
        ).toEqual({ status: 403, code: "owner_required" })
        expect(
          await failure(
            api.post(
              path(admin.employeeId),
              { amount: 1, currency_code: "usd" },
              { headers: buyer.headers }
            )
          )
        ).toEqual({ status: 403, code: "permission_denied" })

        const removed = await api.delete(`${path(buyer.employeeId)}/usd`, {
          headers: admin.headers,
        })
        expect(removed.data).toEqual(
          expect.objectContaining({ object: "spending_limit", deleted: true })
        )
        expect(
          await failure(
            api.delete(`${path(buyer.employeeId)}/usd`, {
              headers: admin.headers,
            })
          )
        ).toEqual({ status: 404, code: undefined })
      })

      it("replaces the limit in the same currency", async () => {
        const companyId = await createCompany("Litware")
        const buyer = await member(companyId, "buyer")

        await setLimit(companyId, buyer.employeeId, {
          amount: 100,
          currency_code: "usd",
        })
        const updated = await setLimit(companyId, buyer.employeeId, {
          amount: 40,
          currency_code: "usd",
          period: "daily",
        })

        expect(updated.data.employee.spending_limits).toEqual([
          expect.objectContaining({ amount: 40, period: "daily" }),
        ])
      })
    })
  },
})
