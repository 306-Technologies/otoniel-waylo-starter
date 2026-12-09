import type {
  IInventoryService,
  IOrderModuleService,
} from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  createInventoryLevelsWorkflow,
  createProductsWorkflow,
  createStockLocationsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateInventoryLevelsWorkflow,
} from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import expireQuotes from "@waylo-commerce/quote/jobs/expire-quotes"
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
type QuoteBody = {
  id: string
  status: string
  draft_order_id: string
  expires_at: string | null
  draft_order: { items: { id: string; unit_price: number }[] }
  order_preview?: { items: { id: string; unit_price: number }[] }
  messages: { text: string; item_id: string | null }[]
}

type SettingsService = {
  createB2BSettings: (data: { key: string; value: unknown }) => Promise<unknown>
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api: rawApi, getContainer }) => {
    // Axios errors carry the request and don't serialise across Jest workers,
    // which hides the real failure. Keep only status and body.
    const plain = (error: { response?: ErrorResponse; message: string }) => {
      const response = error.response
      throw Object.assign(
        new Error(
          response
            ? `${response.status} ${JSON.stringify(response.data)}`
            : error.message
        ),
        { response: response && { status: response.status, data: response.data } }
      )
    }
    const api = {
      get: (url: string, config?: { headers?: Headers }) =>
        rawApi.get(url, config).catch(plain),
      post: (url: string, body?: unknown, config?: { headers?: Headers }) =>
        rawApi.post(url, body, config).catch(plain),
    }
    let fixture: Fixture
    let adminHeaders: Headers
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
        `quote-buyer-${++emailCount}@example.test`
      )
      await api.post(
        `/admin/companies/${companyId}/employees`,
        { customer_id: buyer.customerId, role },
        { headers: adminHeaders }
      )
      return buyer
    }

    const requestQuote = async (headers: Headers, body: object = {}) => {
      const cartId = await createCart(api, fixture, headers)
      const response = await api.post(
        "/store/quotes",
        { cart_id: cartId, ...body },
        { headers }
      )
      return { cartId, quote: response.data.quote as QuoteBody, status: response.status }
    }

    const failure = (promise: Promise<unknown>) =>
      promise.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response
      )

    const setPrice = async (quote: QuoteBody, unitPrice: number, quantity = 1) => {
      const item = quote.draft_order.items[0]
      return api.post(
        `/admin/order-edits/${quote.draft_order_id}/items/item/${item.id}`,
        { quantity, unit_price: unitPrice },
        { headers: adminHeaders }
      )
    }

    // A variant with tracked stock at a location the sales channel ships from.
    const stockedVariant = async (stocked: number) => {
      const container = getContainer()
      const {
        result: [location],
      } = await createStockLocationsWorkflow(container).run({
        input: { locations: [{ name: "Warehouse" }] },
      })
      await linkSalesChannelsToStockLocationWorkflow(container).run({
        input: { id: location.id, add: [fixture.salesChannelId] },
      })
      const {
        result: [product],
      } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: "Pallet wrap",
              status: "published",
              options: [{ title: "Size", values: ["Default"] }],
              variants: [
                {
                  title: "Default",
                  options: { Size: "Default" },
                  manage_inventory: true,
                  prices: [{ amount: 10, currency_code: "usd" }],
                },
              ],
              sales_channels: [{ id: fixture.salesChannelId }],
            },
          ],
        },
      })
      const variantId = product.variants[0].id
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data } = await query.graph({
        entity: "product_variant",
        fields: ["inventory_items.inventory_item_id"],
        filters: { id: variantId },
      })
      const inventoryItemId = data[0]?.inventory_items?.[0]?.inventory_item_id
      if (!inventoryItemId) {
        throw new Error("the variant has no inventory item")
      }
      await createInventoryLevelsWorkflow(container).run({
        input: {
          inventory_levels: [
            {
              inventory_item_id: inventoryItemId,
              location_id: location.id,
              stocked_quantity: stocked,
            },
          ],
        },
      })
      const setStock = (quantity: number) =>
        updateInventoryLevelsWorkflow(container).run({
          input: {
            updates: [
              {
                inventory_item_id: inventoryItemId,
                location_id: location.id,
                stocked_quantity: quantity,
              },
            ],
          },
        })
      return { variantId, inventoryItemId, setStock }
    }

    const reservedQuantity = async (inventoryItemId: string) => {
      const inventory = getContainer().resolve<IInventoryService>(Modules.INVENTORY)
      const reservations = await inventory.listReservationItems({
        inventory_item_id: inventoryItemId,
      })
      return reservations.reduce((sum, r) => sum + Number(r.quantity), 0)
    }

    const requestStockedQuote = async (headers: Headers, variantId: string) => {
      const cartId = await createCart(api, fixture, headers, {
        items: [{ variant_id: variantId, quantity: 5 }],
      })
      const response = await api.post("/store/quotes", { cart_id: cartId }, { headers })
      return response.data.quote as QuoteBody
    }

    it("requests, sends, and accepts a quote at the quoted price", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      const { quote, status } = await requestQuote(buyer.headers, {
        message: "Is there a volume price?",
      })

      expect(status).toBe(201)
      expect(quote.status).toBe("pending_merchant")
      expect(quote.messages.map((m) => m.text)).toEqual(["Is there a volume price?"])

      await setPrice(quote, 7.5)
      const unsent = await api.get(`/store/quotes/${quote.id}`, {
        headers: buyer.headers,
      })
      expect(unsent.data.quote.order_change).toBeUndefined()
      const unsentPreview = await api.get(`/store/quotes/${quote.id}/preview`, {
        headers: buyer.headers,
      })
      expect(unsentPreview.data.quote.order_preview.items[0].unit_price).toBe(10)
      const sent = await api.post(`/admin/quotes/${quote.id}/send`, {}, {
        headers: adminHeaders,
      })
      expect(sent.data.quote.status).toBe("pending_customer")
      const days =
        (new Date(sent.data.quote.expires_at).getTime() - Date.now()) / 86400000
      expect(Math.round(days)).toBe(30)

      const preview = await api.get(`/store/quotes/${quote.id}/preview`, {
        headers: buyer.headers,
      })
      expect(preview.data.quote.order_preview.items[0].unit_price).toBe(7.5)
      expect(preview.data.quote.order_change).toBeUndefined()
      expect(preview.data.quote.order_preview.order_change).toBeUndefined()
      expect(preview.data.quote.order_preview.transactions).toBeUndefined()

      const accepted = await api.post(`/store/quotes/${quote.id}/accept`, {}, {
        headers: buyer.headers,
      })
      expect(accepted.data.quote.status).toBe("accepted")

      const orders = getContainer().resolve<IOrderModuleService>(Modules.ORDER)
      const order = await orders.retrieveOrder(quote.draft_order_id, {
        relations: ["items"],
      })
      expect(order.is_draft_order).toBe(false)
      expect(order.status).toBe("pending")
      expect(Number(order.items?.[0]?.unit_price)).toBe(7.5)

      const edit = await api.post(
        "/admin/order-edits",
        { order_id: quote.draft_order_id },
        { headers: adminHeaders }
      )
      expect(edit.status).toBe(200)
    })

    it("reserves stock once when a repriced quote is accepted", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      const { variantId, inventoryItemId } = await stockedVariant(8)
      const quote = await requestStockedQuote(buyer.headers, variantId)
      await setPrice(quote, 7.5, 5)
      await api.post(`/admin/quotes/${quote.id}/send`, {}, { headers: adminHeaders })

      await api.post(`/store/quotes/${quote.id}/accept`, {}, { headers: buyer.headers })

      expect(await reservedQuantity(inventoryItemId)).toBe(5)
    })

    it("leaves the quote open when stock runs out, and accepts once it's back", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      const { variantId, inventoryItemId, setStock } = await stockedVariant(5)
      const quote = await requestStockedQuote(buyer.headers, variantId)
      await setPrice(quote, 7.5, 5)
      await api.post(`/admin/quotes/${quote.id}/send`, {}, { headers: adminHeaders })
      await setStock(2)

      const failed = await failure(
        api.post(`/store/quotes/${quote.id}/accept`, {}, { headers: buyer.headers })
      )
      expect(failed.status).toBeGreaterThanOrEqual(400)
      const open = await api.get(`/store/quotes/${quote.id}`, { headers: buyer.headers })
      expect(open.data.quote.status).toBe("pending_customer")
      expect(await reservedQuantity(inventoryItemId)).toBe(0)

      await setStock(5)
      const accepted = await api.post(`/store/quotes/${quote.id}/accept`, {}, {
        headers: buyer.headers,
      })
      expect(accepted.data.quote.status).toBe("accepted")
      expect(accepted.data.quote.draft_order.items[0].unit_price).toBe(7.5)
    })

    it("refuses invalid transitions with a stable code", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      const { quote } = await requestQuote(buyer.headers)

      const early = await failure(
        api.post(`/store/quotes/${quote.id}/accept`, {}, { headers: buyer.headers })
      )
      expect(early.status).toBe(400)
      expect(early.data.code).toBe("invalid_quote_transition")

      await api.post(`/admin/quotes/${quote.id}/reject`, {}, { headers: adminHeaders })
      const reopened = await failure(
        api.post(`/store/quotes/${quote.id}/request-changes`, {}, {
          headers: buyer.headers,
        })
      )
      expect(reopened.data.code).toBe("invalid_quote_transition")
    })

    it("lets the buyer reject and then ask for changes", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      const { quote } = await requestQuote(buyer.headers)
      await api.post(`/admin/quotes/${quote.id}/send`, {}, { headers: adminHeaders })

      await api.post(`/store/quotes/${quote.id}/reject`, {}, { headers: buyer.headers })
      const reopened = await api.post(
        `/store/quotes/${quote.id}/request-changes`,
        {},
        { headers: buyer.headers }
      )

      expect(reopened.data.quote.status).toBe("pending_merchant")
      expect(reopened.data.quote.expires_at).toBeNull()
    })

    it("keeps the quoted cart out of checkout and out of a second quote", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      const { cartId } = await requestQuote(buyer.headers)

      const again = await failure(
        api.post("/store/quotes", { cart_id: cartId }, { headers: buyer.headers })
      )
      expect(again.data.code).toBe("cart_quoted")

      const completed = await failure(checkout(api, cartId, buyer.headers))
      expect(completed.data.code).toBe("cart_quoted")
    })

    it("locks the draft order once the quote is sent", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      const { quote } = await requestQuote(buyer.headers)
      await api.post(`/admin/quotes/${quote.id}/send`, {}, { headers: adminHeaders })

      const edit = await failure(setPrice(quote, 1))
      expect(edit.data.code).toBe("quote_not_editable")

      const convert = await failure(
        api.post(`/admin/draft-orders/${quote.draft_order_id}/convert-to-order`, {}, {
          headers: adminHeaders,
        })
      )
      expect(convert.data.code).toBe("quote_not_editable")

      const refused = [
        api.post("/admin/order-edits", { order_id: quote.draft_order_id }, {
          headers: adminHeaders,
        }),
        api.post(`/admin/order-edits/${quote.draft_order_id}/confirm`, {}, {
          headers: adminHeaders,
        }),
        api.post(`/admin/orders/${quote.draft_order_id}/cancel`, {}, {
          headers: adminHeaders,
        }),
        api.post(`/admin/draft-orders/${quote.draft_order_id}`, { email: "x@example.test" }, {
          headers: adminHeaders,
        }),
      ]
      for (const response of await Promise.all(refused.map(failure))) {
        expect(response.data.code).toBe("quote_not_editable")
      }
    })

    it("hands a rejected quote's draft order back to the merchant", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      const { quote } = await requestQuote(buyer.headers)
      await api.post(`/admin/quotes/${quote.id}/reject`, {}, { headers: adminHeaders })

      const cancelled = await rawApi.delete(
        `/admin/order-edits/${quote.draft_order_id}`,
        { headers: adminHeaders }
      )

      expect(cancelled.status).toBe(200)
    })

    it("shows company quotes only to view_company_quotes", async () => {
      const companyId = await createCompany("Northwind")
      const buyer = await member(companyId, "buyer")
      const colleague = await member(companyId, "buyer")
      const admin = await member(companyId, "admin")
      const outsider = await member(await createCompany("Contoso"), "admin")
      const { quote } = await requestQuote(buyer.headers)

      const hidden = await failure(
        api.get(`/store/quotes/${quote.id}`, { headers: colleague.headers })
      )
      expect(hidden.status).toBe(404)

      const foreign = await failure(
        api.get(`/store/quotes/${quote.id}`, { headers: outsider.headers })
      )
      expect(foreign.status).toBe(404)

      const list = await api.get("/store/quotes", { headers: admin.headers })
      expect(list.data.quotes.map((q: QuoteBody) => q.id)).toEqual([quote.id])

      const own = await api.get("/store/quotes", { headers: colleague.headers })
      expect(own.data.quotes).toEqual([])
    })

    it("ties messages to lines on the quote only", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      const { quote } = await requestQuote(buyer.headers)
      const itemId = quote.draft_order.items[0].id

      const posted = await api.post(
        `/store/quotes/${quote.id}/messages`,
        { text: "Can you do better here?", item_id: itemId },
        { headers: buyer.headers }
      )
      expect(posted.data.quote.messages.at(-1)).toMatchObject({
        text: "Can you do better here?",
        item_id: itemId,
      })

      const stray = await failure(
        api.post(
          `/store/quotes/${quote.id}/messages`,
          { text: "And this?", item_id: "ordli_not_on_quote" },
          { headers: buyer.headers }
        )
      )
      expect(stray.data.code).toBe("item_not_in_quote")
    })

    it("expires sent quotes past expires_at", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      const { quote } = await requestQuote(buyer.headers)
      await api.post(`/admin/quotes/${quote.id}/send`, {}, { headers: adminHeaders })
      const quotes = getContainer().resolve<{
        updateQuotes: (data: { id: string; expires_at: Date }) => Promise<unknown>
      }>("quote")
      await quotes.updateQuotes({ id: quote.id, expires_at: new Date(Date.now() - 1000) })

      const late = await failure(
        api.post(`/store/quotes/${quote.id}/accept`, {}, { headers: buyer.headers })
      )
      expect(late.data.code).toBe("quote_expired")

      await expireQuotes(getContainer())
      const expired = await api.get(`/admin/quotes/${quote.id}`, {
        headers: adminHeaders,
      })
      expect(expired.data.quote.status).toBe("expired")
    })

    it("refuses every store quote route while quote.enabled is off", async () => {
      const buyer = await member(await createCompany("Northwind"), "buyer")
      await getContainer()
        .resolve<SettingsService>("b2bSettings")
        .createB2BSettings({ key: "quote.enabled", value: false })

      const response = await failure(api.get("/store/quotes", { headers: buyer.headers }))

      expect(response.status).toBe(403)
      expect(response.data.code).toBe("quotes_disabled")
    })
  },
})
