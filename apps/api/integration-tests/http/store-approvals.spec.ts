import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import expireApprovalRequests from "@waylo-commerce/approval/jobs/expire-approval-requests"
import { createAdminHeaders } from "../helpers/admin-headers"
import {
  checkout,
  createCart,
  createCheckoutFixture,
} from "../helpers/checkout-fixture"
import { signUpCustomer } from "../helpers/customer-auth"

jest.setTimeout(90 * 1000)

type Fixture = Awaited<ReturnType<typeof createCheckoutFixture>>
type ErrorResponse = { status: number; data: { code?: string; message: string } }
type Headers = Record<string, string>
type ApprovalRequestBody = {
  id: string
  status: string
  reasons: string[]
  approvals_count: number
}
type CartModule = {
  listLineItems: (filters: { cart_id: string }) => Promise<{ id: string }[]>
  updateLineItems: (id: string, data: { quantity: number }) => Promise<unknown>
}
type ApprovalModule = {
  updateApprovalRequests: (data: { id: string; expires_at: Date }) => Promise<unknown>
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let fixture: Fixture
    let adminHeaders: Headers
    let emailCount = 0

    beforeEach(async () => {
      fixture = await createCheckoutFixture(getContainer())
      adminHeaders = await createAdminHeaders(getContainer())
    })

    const createCompany = async (settingsOverride: Record<string, unknown>) => {
      const created = await api.post(
        "/admin/companies",
        { name: `Approvals ${++emailCount}`, email: `buying-${emailCount}@approvals.example` },
        { headers: adminHeaders }
      )
      const companyId = created.data.company.id as string
      await api.post(
        `/admin/companies/${companyId}`,
        { settings_override: settingsOverride },
        { headers: adminHeaders }
      )
      return companyId
    }

    const member = async (companyId: string, role: string) => {
      const person = await signUpCustomer(
        api,
        fixture.publishableKey,
        `approver-${++emailCount}@example.test`
      )
      const response = await api.post(
        `/admin/companies/${companyId}/employees`,
        { customer_id: person.customerId, role },
        { headers: adminHeaders }
      )
      return { ...person, employeeId: response.data.employee.id as string }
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

    const complete = async (cartId: string, headers: Headers) => {
      try {
        const result = await checkout(api, cartId, headers)
        return result.type === "order"
          ? "order"
          : result.error.code ?? result.error.message
      } catch (error) {
        const response = (error as { response?: ErrorResponse }).response
        if (!response) {
          throw error
        }
        return response.data.code ?? response.data.message
      }
    }

    const cartOf = (headers: Headers, quantity: number) =>
      createCart(api, fixture, headers, {
        items: [{ variant_id: fixture.variantId, quantity }],
      })

    const requestApproval = async (cartId: string, headers: Headers) => {
      const response = await api.post(
        `/store/carts/${cartId}/approval-requests`,
        {},
        { headers }
      )
      return response.data.approval_request as ApprovalRequestBody
    }

    const decide = (id: string, decision: string, headers: Headers) =>
      api.post(`/store/approval-requests/${id}/decisions`, { decision }, { headers })

    const status = async (cartId: string, headers: Headers) => {
      const response = await api.get(`/store/carts/${cartId}/b2b-status`, {
        headers,
      })
      return response.data.b2b_status
    }

    const threshold = {
      "approval.enabled": true,
      "approval.threshold_amount": { usd: 15 },
    }

    it("lets carts under the threshold check out without approval", async () => {
      const companyId = await createCompany(threshold)
      const buyer = await member(companyId, "buyer")
      const cartId = await cartOf(buyer.headers, 1)

      expect(await status(cartId, buyer.headers)).toEqual(
        expect.objectContaining({ can_checkout: true, blocking: [] })
      )
      expect(await complete(cartId, buyer.headers)).toBe("order")
    })

    it("locks the cart while pending and checks out once approved", async () => {
      const companyId = await createCompany(threshold)
      const approver = await member(companyId, "admin")
      const buyer = await member(companyId, "buyer")
      const cartId = await cartOf(buyer.headers, 2)

      expect(await complete(cartId, buyer.headers)).toBe("approval_required")
      expect(await status(cartId, buyer.headers)).toEqual(
        expect.objectContaining({
          can_checkout: false,
          blocking: ["approval_required"],
          approval: expect.objectContaining({ required: true, reasons: ["threshold"] }),
        })
      )

      const request = await requestApproval(cartId, buyer.headers)
      expect(request).toEqual(
        expect.objectContaining({ status: "pending", reasons: ["threshold"] })
      )
      expect(
        await failure(requestApproval(cartId, buyer.headers))
      ).toEqual({ status: 400, code: "approval_request_open" })

      const cart = await api.get(`/store/carts/${cartId}`, { headers: buyer.headers })
      const lineId = cart.data.cart.items[0].id as string
      expect(
        await failure(
          api.post(
            `/store/carts/${cartId}/line-items`,
            { variant_id: fixture.variantId, quantity: 1 },
            { headers: buyer.headers }
          )
        )
      ).toEqual({ status: 400, code: "cart_locked" })
      expect(
        await failure(
          api.post(
            `/store/carts/${cartId}/line-items/${lineId}`,
            { quantity: 2, metadata: { note: "rush" } },
            { headers: buyer.headers }
          )
        )
      ).toEqual({ status: 400, code: "cart_locked" })
      expect(
        await failure(
          api.delete(`/store/carts/${cartId}/line-items/${lineId}`, {
            headers: buyer.headers,
          })
        )
      ).toEqual({ status: 400, code: "cart_locked" })
      expect(
        await failure(
          api.post(
            `/store/carts/${cartId}`,
            { email: "other@example.test" },
            { headers: buyer.headers }
          )
        )
      ).toEqual({ status: 400, code: "cart_locked" })
      expect((await status(cartId, buyer.headers)).blocking).toEqual(["cart_locked"])

      expect(
        await failure(decide(request.id, "approved", buyer.headers))
      ).toEqual({ status: 403, code: "permission_denied" })

      const approved = await decide(request.id, "approved", approver.headers)
      expect(approved.data.approval_request).toEqual(
        expect.objectContaining({ status: "approved", approvals_count: 1 })
      )
      expect(await status(cartId, buyer.headers)).toEqual(
        expect.objectContaining({ can_checkout: true, blocking: [] })
      )
      expect(await complete(cartId, buyer.headers)).toBe("order")
    })

    it("invalidates an approval when the cart changes", async () => {
      const companyId = await createCompany(threshold)
      const approver = await member(companyId, "admin")
      const buyer = await member(companyId, "buyer")
      const cartId = await cartOf(buyer.headers, 2)
      const request = await requestApproval(cartId, buyer.headers)
      await decide(request.id, "approved", approver.headers)

      await api.post(
        `/store/carts/${cartId}/line-items`,
        { variant_id: fixture.variantId, quantity: 1 },
        { headers: buyer.headers }
      )

      expect(await complete(cartId, buyer.headers)).toBe("approval_required")

      let latest = ""
      for (let attempt = 0; attempt < 100 && latest !== "invalidated"; attempt++) {
        latest = (await status(cartId, buyer.headers)).approval.request.status
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      expect(latest).toBe("invalidated")
      expect((await requestApproval(cartId, buyer.headers)).status).toBe("pending")
    })

    it("invalidates instead of deciding when the cart changed while pending", async () => {
      const companyId = await createCompany(threshold)
      const approver = await member(companyId, "admin")
      const buyer = await member(companyId, "buyer")
      const cartId = await cartOf(buyer.headers, 3)
      const request = await requestApproval(cartId, buyer.headers)

      // A change that slipped past the lock, written straight to the cart.
      // Still over the threshold, so it still needs approval.
      const carts = getContainer().resolve<CartModule>("cart")
      const [line] = await carts.listLineItems({ cart_id: cartId })
      await carts.updateLineItems(line.id, { quantity: 2 })

      const decided = await decide(request.id, "approved", approver.headers)
      expect(decided.data.approval_request).toEqual(
        expect.objectContaining({
          status: "invalidated",
          approvals_count: 0,
          decisions: [],
        })
      )
      expect(await complete(cartId, buyer.headers)).toBe("approval_required")
    })

    it("needs approval again when the delivery address changes", async () => {
      const companyId = await createCompany(threshold)
      const approver = await member(companyId, "admin")
      const buyer = await member(companyId, "buyer")
      const cartId = await cartOf(buyer.headers, 2)
      const request = await requestApproval(cartId, buyer.headers)
      await decide(request.id, "approved", approver.headers)

      await api.post(
        `/store/carts/${cartId}`,
        {
          shipping_address: {
            first_name: "Sam",
            address_1: "9 Elsewhere Road",
            city: "Austin",
            postal_code: "73301",
            country_code: "us",
          },
        },
        { headers: buyer.headers }
      )

      expect(await complete(cartId, buyer.headers)).toBe("approval_required")
    })

    it("lets the buyer ask again after a change that emits no cart event", async () => {
      const companyId = await createCompany(threshold)
      const approver = await member(companyId, "admin")
      const buyer = await member(companyId, "buyer")
      const cartId = await cartOf(buyer.headers, 3)
      const first = await requestApproval(cartId, buyer.headers)
      await decide(first.id, "approved", approver.headers)

      // Like a promotion change: the cart changes and no cart.updated is sent.
      const carts = getContainer().resolve<CartModule>("cart")
      const [line] = await carts.listLineItems({ cart_id: cartId })
      await carts.updateLineItems(line.id, { quantity: 2 })

      expect(await complete(cartId, buyer.headers)).toBe("approval_required")
      const second = await requestApproval(cartId, buyer.headers)
      expect(second.status).toBe("pending")

      const old = await api.get(`/store/approval-requests/${first.id}`, {
        headers: buyer.headers,
      })
      expect(old.data.approval_request.status).toBe("invalidated")
    })

    it("locks every cart route while pending, but not signing in again", async () => {
      const companyId = await createCompany(threshold)
      const buyer = await member(companyId, "buyer")
      const coworker = await member(companyId, "buyer")
      const cartId = await cartOf(buyer.headers, 2)
      await requestApproval(cartId, buyer.headers)
      const cart = await api.get(`/store/carts/${cartId}`, { headers: buyer.headers })
      const lineId = cart.data.cart.items[0].id as string
      const locked = { status: 400, code: "cart_locked" }

      expect(
        await failure(
          api.post(
            `/store/carts/${cartId}/line-items/${lineId}`,
            { quantity: 5 },
            { headers: buyer.headers }
          )
        )
      ).toEqual(locked)
      expect(
        await failure(
          api.post(
            `/store/carts/${cartId}/promotions`,
            { promo_codes: ["SPRING"] },
            { headers: buyer.headers }
          )
        )
      ).toEqual(locked)
      expect(
        await failure(
          api.delete(`/store/carts/${cartId}/promotions`, {
            headers: buyer.headers,
            data: { promo_codes: ["SPRING"] },
          })
        )
      ).toEqual(locked)
      expect(
        await failure(
          api.post(
            `/store/carts/${cartId}/shipping-methods`,
            { option_id: "so_missing" },
            { headers: buyer.headers }
          )
        )
      ).toEqual(locked)
      expect(
        await failure(
          api.post(`/store/carts/${cartId}/customer`, {}, { headers: coworker.headers })
        )
      ).toEqual(locked)
      expect(await complete(cartId, buyer.headers)).toBe("cart_locked")

      const signedInAgain = await api.post(
        `/store/carts/${cartId}/customer`,
        {},
        { headers: buyer.headers }
      )
      expect(signedInAgain.data.cart.id).toBe(cartId)
    })

    it("refuses a decision once the cart was checked out without it", async () => {
      const companyId = await createCompany(threshold)
      const approver = await member(companyId, "admin")
      const buyer = await member(companyId, "buyer")
      const cartId = await cartOf(buyer.headers, 2)
      const request = await requestApproval(cartId, buyer.headers)

      await api.post(
        `/admin/companies/${companyId}`,
        { settings_override: { "approval.enabled": false } },
        { headers: adminHeaders }
      )
      expect(await complete(cartId, buyer.headers)).toBe("order")

      expect(
        await failure(decide(request.id, "approved", approver.headers))
      ).toEqual({ status: 400, code: "approval_not_pending" })
    })

    it("refuses self-approval unless the setting allows it", async () => {
      const companyId = await createCompany(threshold)
      const approver = await member(companyId, "admin")
      const cartId = await cartOf(approver.headers, 2)
      const request = await requestApproval(cartId, approver.headers)

      expect(
        await failure(decide(request.id, "approved", approver.headers))
      ).toEqual({ status: 403, code: "self_approval" })

      await api.post(
        `/admin/companies/${companyId}`,
        { settings_override: { ...threshold, "approval.allow_self_approval": true } },
        { headers: adminHeaders }
      )
      const approved = await decide(request.id, "approved", approver.headers)
      expect(approved.data.approval_request.status).toBe("approved")
    })

    it("rejects with one rejection and unlocks the cart", async () => {
      const companyId = await createCompany({
        ...threshold,
        "approval.required_approvals": 2,
      })
      const first = await member(companyId, "admin")
      const second = await member(companyId, "admin")
      const buyer = await member(companyId, "buyer")
      const cartId = await cartOf(buyer.headers, 2)
      const request = await requestApproval(cartId, buyer.headers)

      const once = await decide(request.id, "approved", first.headers)
      expect(once.data.approval_request).toEqual(
        expect.objectContaining({ status: "pending", approvals_count: 1 })
      )
      expect(
        await failure(decide(request.id, "approved", first.headers))
      ).toEqual({ status: 400, code: "already_decided" })

      const rejected = await decide(request.id, "rejected", second.headers)
      expect(rejected.data.approval_request.status).toBe("rejected")
      expect(await complete(cartId, buyer.headers)).toBe("approval_required")
      await api.post(
        `/store/carts/${cartId}/line-items`,
        { variant_id: fixture.variantId, quantity: 1 },
        { headers: buyer.headers }
      )
    })

    it("expires pending requests after the TTL", async () => {
      const companyId = await createCompany(threshold)
      const buyer = await member(companyId, "buyer")
      const cartId = await cartOf(buyer.headers, 2)
      const request = await requestApproval(cartId, buyer.headers)

      const approvals = getContainer().resolve<ApprovalModule>("approval")
      await approvals.updateApprovalRequests({
        id: request.id,
        expires_at: new Date(Date.now() - 1000),
      })
      await expireApprovalRequests(getContainer())

      const current = await status(cartId, buyer.headers)
      expect(current.approval.request.status).toBe("expired")
      expect(current.blocking).toEqual(["approval_required"])
    })

    it("sends spending limit breaches to approval when set to", async () => {
      const companyId = await createCompany({})
      const approver = await member(companyId, "admin")
      const buyer = await member(companyId, "buyer")
      await api.post(
        `/admin/companies/${companyId}/employees/${buyer.employeeId}/spending-limits`,
        { amount: 15, currency_code: "usd" },
        { headers: adminHeaders }
      )
      const cartId = await cartOf(buyer.headers, 2)

      expect(await complete(cartId, buyer.headers)).toBe("approval_required")
      const request = await requestApproval(cartId, buyer.headers)
      expect(request.reasons).toEqual(["spending_limit"])
      await decide(request.id, "approved", approver.headers)
      expect(await complete(cartId, buyer.headers)).toBe("order")

      await api.post(
        `/admin/companies/${companyId}`,
        { settings_override: { "spending.over_limit_action": "block" } },
        { headers: adminHeaders }
      )
      const blocked = await cartOf(buyer.headers, 1)
      expect(await complete(blocked, buyer.headers)).toBe("spending_limit_exceeded")
      expect(
        await failure(requestApproval(blocked, buyer.headers))
      ).toEqual({ status: 400, code: "approval_not_needed" })
    })

    it("shows requests to their requester and the company's approvers", async () => {
      const companyId = await createCompany(threshold)
      const approver = await member(companyId, "admin")
      const buyer = await member(companyId, "buyer")
      const other = await member(companyId, "buyer")
      const request = await requestApproval(await cartOf(buyer.headers, 2), buyer.headers)

      const forApprover = await api.get("/store/approval-requests", {
        headers: approver.headers,
      })
      const forOther = await api.get("/store/approval-requests", {
        headers: other.headers,
      })
      expect(forApprover.data.approval_requests.map((r: { id: string }) => r.id)).toEqual([
        request.id,
      ])
      expect(forOther.data.approval_requests).toEqual([])
      expect(
        await failure(
          api.get(`/store/approval-requests/${request.id}`, { headers: other.headers })
        )
      ).toEqual({ status: 404, code: undefined })

      const admin = await api.get(`/admin/approval-requests/${request.id}`, {
        headers: adminHeaders,
      })
      expect(admin.data.approval_request).toEqual(
        expect.objectContaining({
          id: request.id,
          items: [expect.objectContaining({ quantity: 2, unit_price: 10 })],
        })
      )
    })
  },
})
