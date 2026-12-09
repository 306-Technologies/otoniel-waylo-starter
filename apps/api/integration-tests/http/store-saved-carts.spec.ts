import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import { createCart, createCheckoutFixture } from "../helpers/checkout-fixture"
import { signUpCustomer } from "../helpers/customer-auth"

jest.setTimeout(90 * 1000)

type Fixture = Awaited<ReturnType<typeof createCheckoutFixture>>
type Headers = Record<string, string>
type ErrorResponse = { status: number; data: { code?: string; message: string } }
type SavedCart = { id: string; cart_id: string; shared: boolean; is_owner: boolean; item_count: number }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let fixture: Fixture
    let admin: Headers
    let emailCount = 0

    beforeEach(async () => {
      fixture = await createCheckoutFixture(getContainer())
      admin = await createAdminHeaders(getContainer())
    })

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

    const createCompany = async (name: string) =>
      (await api.post("/admin/companies", { name, email: `buying@${name.toLowerCase()}.example` }, { headers: admin })).data
        .company.id as string

    const member = async (companyId: string, role: string) => {
      const buyer = await signUpCustomer(api, fixture.publishableKey, `saver-${++emailCount}@example.test`)
      await api.post(`/admin/companies/${companyId}/employees`, { customer_id: buyer.customerId, role }, { headers: admin })
      return buyer
    }

    const save = async (headers: Headers, name: string): Promise<SavedCart> => {
      const cartId = await createCart(api, fixture, headers, { items: [{ variant_id: fixture.variantId, quantity: 2 }] })
      return (await api.post("/store/saved-carts", { cart_id: cartId, name }, { headers })).data.saved_cart
    }

    const list = async (headers: Headers): Promise<SavedCart[]> =>
      (await api.get("/store/saved-carts", { headers })).data.saved_carts

    it("saves several carts, renames, adds over time and deletes", async () => {
      const buyer = await signUpCustomer(api, fixture.publishableKey, `saver-${++emailCount}@example.test`)
      const first = await save(buyer.headers, "Monthly restock")
      const second = await save(buyer.headers, "Office move")
      expect(first).toEqual(expect.objectContaining({ name: "Monthly restock", shared: false, is_owner: true, item_count: 2 }))
      expect((await list(buyer.headers)).map(({ id }) => id).sort()).toEqual([first.id, second.id].sort())

      expect(
        await failure(api.post("/store/saved-carts", { cart_id: first.cart_id, name: "Again" }, { headers: buyer.headers }))
      ).toEqual(expect.objectContaining({ status: 400 }))

      await api.post(`/store/saved-carts/${first.id}`, { name: "Weekly restock" }, { headers: buyer.headers })
      const grown = await api.post(
        `/store/saved-carts/${first.id}/line-items`,
        { items: [{ variant_id: fixture.variantId, quantity: 3 }] },
        { headers: buyer.headers }
      )
      expect(grown.data.saved_cart).toEqual(expect.objectContaining({ name: "Weekly restock", item_count: 5 }))

      const deleted = await api.delete(`/store/saved-carts/${second.id}`, { headers: buyer.headers })
      expect(deleted.data).toEqual({ id: second.id, object: "saved_cart", deleted: true })
      expect((await list(buyer.headers)).map(({ id }) => id)).toEqual([first.id])
    })

    it("shares a cart with colleagues, who add to it and copy it, and hides it elsewhere", async () => {
      const companyId = await createCompany("Northwind")
      const owner = await member(companyId, "buyer")
      const colleague = await member(companyId, "buyer")
      const viewer = await member(companyId, "viewer")
      const outsider = await member(await createCompany("Contoso"), "buyer")
      const saved = await save(owner.headers, "Shared restock")

      expect(await list(colleague.headers)).toEqual([])
      expect(await failure(api.get(`/store/saved-carts/${saved.id}`, { headers: colleague.headers }))).toEqual(
        expect.objectContaining({ status: 404 })
      )

      const shared = await api.post(`/store/saved-carts/${saved.id}`, { shared: true }, { headers: owner.headers })
      expect(shared.data.saved_cart).toEqual(expect.objectContaining({ shared: true, company_id: companyId }))

      expect(await list(colleague.headers)).toEqual([expect.objectContaining({ id: saved.id, is_owner: false })])
      expect(await list(outsider.headers)).toEqual([])
      expect(await failure(api.get(`/store/saved-carts/${saved.id}`, { headers: outsider.headers }))).toEqual(
        expect.objectContaining({ status: 404 })
      )
      expect(
        await failure(api.post(`/store/saved-carts/${saved.id}`, { name: "Mine now" }, { headers: colleague.headers }))
      ).toEqual(expect.objectContaining({ status: 404 }))

      await api.post(
        `/store/saved-carts/${saved.id}/line-items`,
        { items: [{ variant_id: fixture.variantId, quantity: 1 }] },
        { headers: colleague.headers }
      )
      expect(
        await failure(
          api.post(
            `/store/saved-carts/${saved.id}/line-items`,
            { items: [{ variant_id: fixture.variantId, quantity: 1 }] },
            { headers: viewer.headers }
          )
        )
      ).toEqual({ status: 403, code: "permission_denied" })

      const own = (await api.post("/store/carts", { region_id: fixture.regionId }, { headers: colleague.headers })).data.cart
        .id as string
      const copied = await api.post(`/store/saved-carts/${saved.id}/copy`, { cart_id: own }, { headers: colleague.headers })
      expect(copied.data).toEqual({ cart_id: own, added: 1 })
      const cart = (await api.get(`/store/carts/${own}`, { headers: colleague.headers })).data.cart
      expect(cart.items).toEqual([expect.objectContaining({ variant_id: fixture.variantId, quantity: 3 })])

      await api.post(`/store/saved-carts/${saved.id}`, { shared: false }, { headers: owner.headers })
      expect(await list(colleague.headers)).toEqual([])
    })

    it("refuses sharing without a company", async () => {
      const loner = await signUpCustomer(api, fixture.publishableKey, `saver-${++emailCount}@example.test`)
      const saved = await save(loner.headers, "Solo")
      expect(await failure(api.post(`/store/saved-carts/${saved.id}`, { shared: true }, { headers: loner.headers }))).toEqual(
        expect.objectContaining({ status: 404 })
      )
    })
  },
})
