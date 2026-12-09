import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import { createCart, createCheckoutFixture } from "../helpers/checkout-fixture"
import { signUpCustomer } from "../helpers/customer-auth"

jest.setTimeout(90 * 1000)

type Fixture = Awaited<ReturnType<typeof createCheckoutFixture>>
type ErrorResponse = { status: number; data: { code?: string; message: string } }
type Headers = Record<string, string>
type Variant = { id: string; calculated_price?: { calculated_amount: number } | null }
type Product = { id: string; variants: Variant[] }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let fixture: Fixture
    let admin: Headers
    let guest: Headers
    let buyer: Headers

    beforeEach(async () => {
      fixture = await createCheckoutFixture(getContainer())
      admin = await createAdminHeaders(getContainer())
      guest = { "x-publishable-api-key": fixture.publishableKey }
      buyer = await approvedBuyer("buyer@example.com")
    })

    const approvedBuyer = async (email: string): Promise<Headers> => {
      const { headers } = await signUpCustomer(api, fixture.publishableKey, email)
      await api.post("/store/companies", { company: { name: "Northwind", email } }, { headers })
      return headers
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

    const setSettings = (settings: Record<string, unknown>) =>
      api.post("/admin/b2b-settings", { settings }, { headers: admin })

    const listProducts = async (headers: Headers): Promise<Product[]> =>
      (
        await api.get(`/store/products?region_id=${fixture.regionId}&fields=*variants.calculated_price`, {
          headers,
        })
      ).data.products

    const priceOf = (products: Product[]) => products[0]?.variants[0]?.calculated_price?.calculated_amount

    it("tells the storefront the catalog settings", async () => {
      await setSettings({ "catalog.visibility": "login_to_see_prices" })

      const response = await api.get("/store/b2b-settings", { headers: guest })

      expect(response.data).toEqual({
        settings: { "catalog.visibility": "login_to_see_prices", "catalog.mode": "commerce", "quote.enabled": true },
      })
    })

    describe("public", () => {
      it("shows prices and takes carts from guests", async () => {
        expect(priceOf(await listProducts(guest))).toBe(10)
        expect(await createCart(api, fixture, guest)).toEqual(expect.any(String))
      })
    })

    describe("login to see prices", () => {
      beforeEach(() => setSettings({ "catalog.visibility": "login_to_see_prices" }))

      it("lists products for guests without any price", async () => {
        const products = await listProducts(guest)

        expect(products).toHaveLength(1)
        expect(JSON.stringify(products)).not.toMatch(/calculated_price|calculated_amount/)

        const variants = (
          await api.get(`/store/product-variants?region_id=${fixture.regionId}&fields=*calculated_price`, {
            headers: guest,
          })
        ).data.variants
        expect(variants).toHaveLength(1)
        expect(JSON.stringify(variants)).not.toMatch(/calculated_price|calculated_amount/)
      })

      it("lists categories with their products for guests, without prices", async () => {
        const { data } = await api.post(
          "/admin/product-categories",
          { name: "Towels", is_active: true },
          { headers: admin }
        )
        await api.post(
          `/admin/product-categories/${data.product_category.id}/products`,
          { add: [fixture.productId] },
          { headers: admin }
        )

        const categories = (
          await api.get(
            "/store/product-categories?fields=*products,*products.variants",
            { headers: guest }
          )
        ).data.product_categories

        expect(categories[0].products).toHaveLength(1)
        expect(JSON.stringify(categories)).not.toMatch(/calculated_price|calculated_amount|"prices"/)
      })

      it("treats an admin token as a guest", async () => {
        expect(JSON.stringify(await listProducts({ ...guest, ...admin }))).not.toMatch(/calculated_amount/)
      })

      it("shows prices to a signed-in buyer", async () => {
        expect(priceOf(await listProducts(buyer))).toBe(10)
      })

      it("treats an account without an approved company as a guest", async () => {
        const registered = (await signUpCustomer(api, fixture.publishableKey, "anyone@example.com")).headers
        await setSettings({ "company.signup_requires_approval": true })
        const pending = await approvedBuyer("pending@example.com")

        for (const headers of [registered, pending]) {
          expect(JSON.stringify(await listProducts(headers))).not.toMatch(/calculated_amount/)
          expect(await failure(createCart(api, fixture, headers))).toEqual({ status: 401, code: undefined })
        }
      })

      it("asks guests to sign in for a cart, and lets a buyer have one", async () => {
        expect(await failure(createCart(api, fixture, guest))).toEqual({ status: 401, code: undefined })
        expect(await createCart(api, fixture, buyer)).toEqual(expect.any(String))
      })
    })

    describe("login to view", () => {
      beforeEach(() => setSettings({ "catalog.visibility": "login_to_view" }))

      it("asks guests to sign in for every catalog route", async () => {
        for (const path of [
          "/store/products",
          "/store/product-variants",
          "/store/product-categories",
          "/store/collections",
          "/store/product-tags",
          "/store/product-types",
          "/store/product-options",
          `/store/quantity-rules?variant_id=${fixture.variantId}`,
        ]) {
          expect({ path, ...(await failure(api.get(path, { headers: guest }))) }).toEqual({
            path,
            status: 401,
            code: undefined,
          })
        }
        expect(await failure(createCart(api, fixture, guest))).toEqual({ status: 401, code: undefined })
      })

      it("shows a signed-in buyer the catalog with prices", async () => {
        expect(priceOf(await listProducts(buyer))).toBe(10)
        expect((await api.get("/store/product-categories", { headers: buyer })).status).toBe(200)
        expect((await api.get("/store/collections", { headers: buyer })).status).toBe(200)
      })
    })

    describe("catalog only", () => {
      it("keeps the catalog and prices but turns off carts, checkout and quotes", async () => {
        const cartId = await createCart(api, fixture, buyer)
        await setSettings({ "catalog.mode": "catalog_only" })

        expect(priceOf(await listProducts(guest))).toBe(10)
        const refused = { status: 403, code: "catalog_only" }
        expect(await failure(createCart(api, fixture, buyer))).toEqual(refused)
        expect(await failure(api.get(`/store/carts/${cartId}`, { headers: buyer }))).toEqual(refused)
        expect(await failure(api.post(`/store/carts/${cartId}/complete`, {}, { headers: buyer }))).toEqual(refused)
        expect(
          await failure(api.post("/store/payment-collections", { cart_id: cartId }, { headers: buyer }))
        ).toEqual(refused)
        expect(await failure(api.get("/store/quotes", { headers: buyer }))).toEqual(refused)
      })
    })
  },
})
