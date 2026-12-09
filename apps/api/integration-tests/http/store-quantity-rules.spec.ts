import { createProductsWorkflow } from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import { checkout, createCart, createCheckoutFixture } from "../helpers/checkout-fixture"

jest.setTimeout(90 * 1000)

type Fixture = Awaited<ReturnType<typeof createCheckoutFixture>>
type ErrorResponse = { status: number; data: { code?: string; message: string } }
type Headers = Record<string, string>
type QuantityRule = { id: string; variant_id: string; sold_by: string; min_quantity: number; increment: number }
type Cart = { id: string; items: { id: string; variant_id: string; quantity: number }[] }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let fixture: Fixture
    let admin: Headers
    let store: Headers

    beforeEach(async () => {
      fixture = await createCheckoutFixture(getContainer())
      admin = await createAdminHeaders(getContainer())
      store = { "x-publishable-api-key": fixture.publishableKey }
    })

    const failure = async (request: Promise<unknown>) => {
      try {
        await request
      } catch (error) {
        const response = (error as { response?: ErrorResponse }).response
        if (!response) {
          throw error
        }
        return { status: response.status, code: response.data.code, message: response.data.message }
      }
      throw new Error("expected the request to fail")
    }

    const complete = async (cartId: string) => {
      try {
        const result = await checkout(api, cartId, store)
        return result.type === "order" ? "order" : result.error.code ?? result.error.message
      } catch (error) {
        const response = (error as { response?: ErrorResponse }).response
        if (!response) {
          throw error
        }
        return response.data.code ?? response.data.message
      }
    }

    const setRule = async (body: Record<string, unknown>): Promise<QuantityRule> =>
      (await api.post(`/admin/product-variants/${fixture.variantId}/quantity-rule`, body, { headers: admin })).data
        .quantity_rule

    const casesOfTwelve = { sold_by: "case", min_quantity: 24, increment: 12 }

    const cartOf = (quantity: number) =>
      createCart(api, fixture, store, { items: [{ variant_id: fixture.variantId, quantity }] })

    const getCart = async (cartId: string): Promise<Cart> =>
      (await api.get(`/store/carts/${cartId}`, { headers: store })).data.cart

    const addItem = (cartId: string, quantity: number) =>
      api.post(`/store/carts/${cartId}/line-items`, { variant_id: fixture.variantId, quantity }, { headers: store })

    const updateItem = (cartId: string, lineId: string, quantity: number) =>
      api.post(`/store/carts/${cartId}/line-items/${lineId}`, { quantity }, { headers: store })

    describe("admin", () => {
      it("sets, reads, replaces and removes a variant's rule", async () => {
        const path = `/admin/product-variants/${fixture.variantId}/quantity-rule`
        expect((await api.get(path, { headers: admin })).data).toEqual({ quantity_rule: null })

        const created = await setRule(casesOfTwelve)
        expect(created).toEqual(expect.objectContaining({ variant_id: fixture.variantId, ...casesOfTwelve }))
        expect((await api.get(path, { headers: admin })).data.quantity_rule).toEqual(created)

        const replaced = await setRule({ sold_by: "unit", min_quantity: 10, increment: 5 })
        expect(replaced).toEqual(
          expect.objectContaining({ id: created.id, sold_by: "unit", min_quantity: 10, increment: 5 })
        )

        const removed = await api.delete(path, { headers: admin })
        expect(removed.data).toEqual({ id: created.id, object: "quantity_rule", deleted: true })
        expect((await api.get(path, { headers: admin })).data).toEqual({ quantity_rule: null })
        expect(await failure(api.delete(path, { headers: admin }))).toEqual(expect.objectContaining({ status: 404 }))
      })

      it("refuses a minimum off the increment and unknown variants", async () => {
        expect(await failure(setRule({ sold_by: "case", min_quantity: 18, increment: 12 }))).toEqual(
          expect.objectContaining({ status: 400 })
        )
        expect(await failure(setRule({ sold_by: "unit", min_quantity: 0, increment: 1 }))).toEqual(
          expect.objectContaining({ status: 400 })
        )
        expect(
          await failure(
            api.post("/admin/product-variants/variant_missing/quantity-rule", casesOfTwelve, { headers: admin })
          )
        ).toEqual(expect.objectContaining({ status: 404 }))
        expect(
          await failure(api.get("/admin/product-variants/variant_missing/quantity-rule", { headers: admin }))
        ).toEqual(expect.objectContaining({ status: 404 }))
      })
    })

    describe("store", () => {
      it("lists the rules of the variants asked for", async () => {
        const rule = await setRule(casesOfTwelve)
        const response = await api.get(
          `/store/quantity-rules?variant_id=${fixture.variantId}&variant_id=variant_without_rule`,
          { headers: store }
        )
        expect(response.data).toEqual({ quantity_rules: [expect.objectContaining({ id: rule.id, ...casesOfTwelve })] })

        const single = await api.get(`/store/quantity-rules?variant_id=${fixture.variantId}`, { headers: store })
        expect(single.data.quantity_rules).toHaveLength(1)
        expect(await failure(api.get("/store/quantity-rules", { headers: store }))).toEqual(
          expect.objectContaining({ status: 400 })
        )
      })

      it("leaves out variants of products that aren't published", async () => {
        const {
          result: [draft],
        } = await createProductsWorkflow(getContainer()).run({
          input: {
            products: [
              {
                title: "Unreleased towel",
                status: "draft",
                options: [{ title: "Size", values: ["Default"] }],
                variants: [{ title: "Default", options: { Size: "Default" }, prices: [] }],
              },
            ],
          },
        })
        const draftVariantId = draft.variants[0].id
        await api.post(`/admin/product-variants/${draftVariantId}/quantity-rule`, casesOfTwelve, { headers: admin })

        const response = await api.get(`/store/quantity-rules?variant_id=${draftVariantId}`, { headers: store })
        expect(response.data).toEqual({ quantity_rules: [] })
      })

      it("refuses carts created below the minimum or off the increment", async () => {
        await setRule(casesOfTwelve)

        expect(await failure(cartOf(12))).toEqual({
          status: 400,
          code: "quantity_below_minimum",
          message:
            "Shop towel (Default) has a minimum order of 24 units (2 cases of 12). This cart would have 12 units.",
        })
        expect(await failure(cartOf(30))).toEqual(
          expect.objectContaining({ status: 400, code: "quantity_not_in_increment" })
        )
        const cartId = await cartOf(36)
        expect((await getCart(cartId)).items).toEqual([expect.objectContaining({ quantity: 36 })])
      })

      it("checks an added quantity against the variant's total in the cart", async () => {
        const cartId = await cartOf(1)
        await setRule(casesOfTwelve)

        expect(await failure(addItem(cartId, 12))).toEqual(
          expect.objectContaining({ status: 400, code: "quantity_below_minimum" })
        )
        expect(await failure(addItem(cartId, 29))).toEqual(
          expect.objectContaining({ status: 400, code: "quantity_not_in_increment" })
        )
        await addItem(cartId, 23)
        expect((await getCart(cartId)).items).toEqual([expect.objectContaining({ quantity: 24 })])
        await addItem(cartId, 12)
        expect((await getCart(cartId)).items).toEqual([expect.objectContaining({ quantity: 36 })])
      })

      it("checks a line's new quantity and always allows removing it", async () => {
        await setRule(casesOfTwelve)
        const cartId = await cartOf(24)
        const [line] = (await getCart(cartId)).items

        expect(await failure(updateItem(cartId, line.id, 25))).toEqual(
          expect.objectContaining({ status: 400, code: "quantity_not_in_increment" })
        )
        expect(await failure(updateItem(cartId, line.id, 12))).toEqual(
          expect.objectContaining({ status: 400, code: "quantity_below_minimum" })
        )
        await updateItem(cartId, line.id, 48)
        expect((await getCart(cartId)).items).toEqual([expect.objectContaining({ quantity: 48 })])

        await updateItem(cartId, line.id, 0)
        expect((await getCart(cartId)).items).toEqual([])
      })

      it("refuses checkout when a line breaks a rule set after it was added", async () => {
        const cartId = await cartOf(5)
        await setRule(casesOfTwelve)

        expect(await complete(cartId)).toBe("quantity_below_minimum")

        const [line] = (await getCart(cartId)).items
        await updateItem(cartId, line.id, 24)
        expect(await complete(cartId)).toBe("order")
      })

      it("leaves variants without a rule alone", async () => {
        const cartId = await cartOf(7)
        await addItem(cartId, 2)
        expect((await getCart(cartId)).items).toEqual([expect.objectContaining({ quantity: 9 })])
        expect(await complete(cartId)).toBe("order")
      })
    })
  },
})
