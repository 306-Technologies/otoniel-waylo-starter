import { createProductsWorkflow } from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import { checkout, createCart, createCheckoutFixture } from "../helpers/checkout-fixture"
import { signUpCustomer } from "../helpers/customer-auth"

jest.setTimeout(90 * 1000)

type Fixture = Awaited<ReturnType<typeof createCheckoutFixture>>
type Headers = Record<string, string>
type ErrorResponse = { status: number; data: { code?: string; message: string } }
type Lookup = {
  lines: { sku: string; quantity: number; rows: number[]; variant_id: string; unit_price: number | null }[]
  errors: { row: number; sku: string | null; reason: string }[]
}
type Cart = { items: { variant_id: string; quantity: number }[] }

const SKUS = Array.from({ length: 20 }, (_, index) => `QO-${index + 1}`)

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let fixture: Fixture
    let buyer: { customerId: string; headers: Headers }
    let emailCount = 0

    beforeEach(async () => {
      fixture = await createCheckoutFixture(getContainer())
      await createProductsWorkflow(getContainer()).run({
        input: {
          products: [
            {
              title: "Quick order catalog",
              status: "published",
              options: [{ title: "Sku", values: SKUS }],
              variants: SKUS.map((sku) => ({
                title: sku,
                sku,
                options: { Sku: sku },
                manage_inventory: false,
                prices: [{ amount: 5, currency_code: "usd" }],
              })),
              sales_channels: [{ id: fixture.salesChannelId }],
            },
          ],
        },
      })
      buyer = await signUpCustomer(api, fixture.publishableKey, `quick-${++emailCount}@example.test`)
    })

    const failure = async (request: Promise<unknown>) => {
      try {
        await request
      } catch (error) {
        const response = (error as { response?: ErrorResponse }).response
        if (!response) {
          throw error
        }
        return response.status
      }
      throw new Error("expected the request to fail")
    }

    const emptyCart = async (headers: Headers) =>
      (await api.post("/store/carts", { region_id: fixture.regionId }, { headers })).data.cart.id as string

    const getCart = async (cartId: string, headers: Headers): Promise<Cart> =>
      (await api.get(`/store/carts/${cartId}`, { headers })).data.cart

    it("looks up 20 typed SKUs, reports bad rows, and bulk adds the matches", async () => {
      const cartId = await emptyCart(buyer.headers)
      const items = [
        ...SKUS.map((sku) => ({ sku, quantity: 2 })),
        { sku: "NOPE-1", quantity: 1 },
        { sku: "QO-1", quantity: 1.5 },
        { sku: "", quantity: 1 },
      ]
      const lookup: Lookup = (await api.post("/store/quick-order/lookup", { cart_id: cartId, items }, { headers: buyer.headers }))
        .data
      expect(lookup.lines).toHaveLength(20)
      expect(lookup.lines[0]).toEqual(expect.objectContaining({ sku: "QO-1", quantity: 2, unit_price: 5, rows: [1] }))
      expect(lookup.errors).toEqual([
        { row: 21, sku: "NOPE-1", quantity: 1, reason: "not_found" },
        { row: 22, sku: "QO-1", quantity: 1.5, reason: "invalid_quantity" },
        { row: 23, sku: null, quantity: 1, reason: "missing_sku" },
      ])

      const added = await api.post(
        `/store/carts/${cartId}/line-items/bulk`,
        { items: lookup.lines.map(({ variant_id, quantity }) => ({ variant_id, quantity })) },
        { headers: buyer.headers }
      )
      expect(added.data).toEqual({ cart_id: cartId, added: 20 })
      const cart = await getCart(cartId, buyer.headers)
      expect(cart.items).toHaveLength(20)
      expect(cart.items.every((item) => item.quantity === 2)).toBe(true)
    })

    it("reads a CSV with a header and reports unreadable lines", async () => {
      const cartId = await emptyCart(buyer.headers)
      const csv = ["sku,quantity", ...SKUS.map((sku) => `${sku},1`), "QO-1,3", "broken line", ""].join("\n")
      const lookup: Lookup = (await api.post("/store/quick-order/csv", { cart_id: cartId, csv }, { headers: buyer.headers }))
        .data
      expect(lookup.lines).toHaveLength(20)
      expect(lookup.lines[0]).toEqual(expect.objectContaining({ sku: "QO-1", quantity: 4, rows: [2, 22] }))
      expect(lookup.errors).toEqual([expect.objectContaining({ row: 23, reason: "invalid_row" })])
    })

    it("refuses invalid bulk quantities and other customers' carts", async () => {
      const cartId = await emptyCart(buyer.headers)
      const bulk = (id: string, quantity: number, headers: Headers) =>
        api.post(`/store/carts/${id}/line-items/bulk`, { items: [{ variant_id: fixture.variantId, quantity }] }, { headers })
      expect(await failure(bulk(cartId, 0, buyer.headers))).toBe(400)
      expect(await failure(bulk(cartId, 1.5, buyer.headers))).toBe(400)

      const other = await signUpCustomer(api, fixture.publishableKey, `quick-${++emailCount}@example.test`)
      expect(await failure(bulk(cartId, 1, other.headers))).toBe(404)
      expect(
        await failure(
          api.post("/store/quick-order/lookup", { cart_id: cartId, items: [{ sku: "QO-1", quantity: 1 }] }, { headers: other.headers })
        )
      ).toBe(404)
      expect(await failure(bulk(cartId, 1, { "x-publishable-api-key": fixture.publishableKey }))).toBe(401)
    })

    it("reorders a past order into a new cart", async () => {
      const cartId = await createCart(api, fixture, buyer.headers, {
        email: "quick@example.test",
        items: [{ variant_id: fixture.variantId, quantity: 3 }],
      })
      const placed = await checkout(api, cartId, buyer.headers)
      if (placed.type !== "order") {
        throw new Error(placed.error.message)
      }
      const next = await emptyCart(buyer.headers)
      const reordered = await api.post(`/store/orders/${placed.order.id}/reorder`, { cart_id: next }, { headers: buyer.headers })
      expect(reordered.data).toEqual({ cart_id: next, added: 1, skipped: [] })
      expect((await getCart(next, buyer.headers)).items).toEqual([
        expect.objectContaining({ variant_id: fixture.variantId, quantity: 3 }),
      ])

      const other = await signUpCustomer(api, fixture.publishableKey, `quick-${++emailCount}@example.test`)
      const theirs = await emptyCart(other.headers)
      expect(
        await failure(api.post(`/store/orders/${placed.order.id}/reorder`, { cart_id: theirs }, { headers: other.headers }))
      ).toBe(404)
    })
  },
})
