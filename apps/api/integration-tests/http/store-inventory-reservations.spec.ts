import type { IInventoryService, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  createProductsWorkflow,
  createStockLocationsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import { checkout, createCart, createCheckoutFixture } from "../helpers/checkout-fixture"

jest.setTimeout(120 * 1000)

type ErrorResponse = { status: number; data: { code?: string; message: string } }
type Headers = Record<string, string>
type Stock = { variantId: string; inventoryItemId: string; locationId: string }
type VariantRow = { inventory_items: { inventory_item_id: string }[] }

async function createTrackedVariant(container: MedusaContainer, salesChannelId: string): Promise<Stock> {
  const {
    result: [location],
  } = await createStockLocationsWorkflow(container).run({ input: { locations: [{ name: "External warehouse" }] } })
  await linkSalesChannelsToStockLocationWorkflow(container).run({ input: { id: location.id, add: [salesChannelId] } })
  const {
    result: [product],
  } = await createProductsWorkflow(container).run({
    input: {
      products: [
        {
          title: "Nitrile gloves",
          status: "published",
          options: [{ title: "Size", values: ["M"] }],
          variants: [
            {
              title: "M",
              sku: "GLOVE-M",
              options: { Size: "M" },
              manage_inventory: true,
              prices: [{ amount: 10, currency_code: "usd" }],
            },
          ],
          sales_channels: [{ id: salesChannelId }],
        },
      ],
    },
  })
  const variantId = product.variants[0].id
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "variant",
    fields: ["inventory_items.inventory_item_id"],
    filters: { id: variantId },
  })
  const [variant] = data as VariantRow[]
  const inventoryItemId = variant.inventory_items[0].inventory_item_id
  // The fixture has no shipping options; stock is what's under test.
  await container
    .resolve<IInventoryService>(Modules.INVENTORY)
    .updateInventoryItems({ id: inventoryItemId, requires_shipping: false })

  return { variantId, inventoryItemId, locationId: location.id }
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let fixture: Awaited<ReturnType<typeof createCheckoutFixture>>
    let admin: Headers
    let store: Headers
    let stock: Stock

    beforeEach(async () => {
      fixture = await createCheckoutFixture(getContainer())
      admin = await createAdminHeaders(getContainer())
      store = { "x-publishable-api-key": fixture.publishableKey }
      stock = await createTrackedVariant(getContainer(), fixture.salesChannelId)
    })

    const inventory = () => getContainer().resolve<IInventoryService>(Modules.INVENTORY)

    // What a connected stock system calls: the native admin batch route.
    const writeStock = (stocked_quantity: number, action: "create" | "update" = "update") =>
      api.post(
        "/admin/inventory-items/location-levels/batch",
        {
          [action]: [
            { inventory_item_id: stock.inventoryItemId, location_id: stock.locationId, stocked_quantity },
          ],
        },
        { headers: admin }
      )

    const level = () => inventory().retrieveInventoryLevelByItemAndLocation(stock.inventoryItemId, stock.locationId)

    const reservations = () => inventory().listReservationItems({ inventory_item_id: stock.inventoryItemId })

    const cartOf = (quantity: number) =>
      createCart(api, fixture, store, { items: [{ variant_id: stock.variantId, quantity }] })

    const complete = async (cartId: string): Promise<{ orderId: string } | { failed: string }> => {
      try {
        const result = await checkout(api, cartId, store)
        return result.type === "order" ? { orderId: result.order.id } : { failed: result.error.message }
      } catch (error) {
        const response = (error as { response?: ErrorResponse }).response
        if (!response) {
          throw error
        }
        return { failed: response.data.message }
      }
    }

    it("reserves the last unit for one of two parallel checkouts only", async () => {
      await writeStock(1, "create")
      const carts = await Promise.all([cartOf(1), cartOf(1)])

      const results = await Promise.all(carts.map(complete))

      expect(results.filter((result) => "orderId" in result)).toHaveLength(1)
      expect(results.filter((result) => "failed" in result)).toHaveLength(1)
      expect(await reservations()).toHaveLength(1)
      expect(await level()).toEqual(expect.objectContaining({ stocked_quantity: 1, reserved_quantity: 1 }))
    })

    it("holds nothing for a checkout that fails, so it can complete once stock arrives", async () => {
      await writeStock(1, "create")
      const [first, second] = await Promise.all([cartOf(1), cartOf(1)])
      expect(await complete(first)).toEqual({ orderId: expect.any(String) })

      expect(await complete(second)).toEqual({ failed: expect.any(String) })
      expect(await reservations()).toHaveLength(1)

      await writeStock(2)
      expect(await complete(second)).toEqual({ orderId: expect.any(String) })
      expect(await level()).toEqual(expect.objectContaining({ stocked_quantity: 2, reserved_quantity: 2 }))
    })

    it("leaves reservations alone when the stock system writes a new quantity", async () => {
      await writeStock(5, "create")
      expect(await complete(await cartOf(2))).toEqual({ orderId: expect.any(String) })

      await writeStock(3)

      expect(await level()).toEqual(expect.objectContaining({ stocked_quantity: 3, reserved_quantity: 2 }))
    })

    it("releases the reservation when the order is cancelled", async () => {
      await writeStock(1, "create")
      const placed = await complete(await cartOf(1))
      if (!("orderId" in placed)) {
        throw new Error(`checkout failed: ${placed.failed}`)
      }

      await api.post(`/admin/orders/${placed.orderId}/cancel`, {}, { headers: admin })

      expect(await reservations()).toHaveLength(0)
      expect(await level()).toEqual(expect.objectContaining({ stocked_quantity: 1, reserved_quantity: 0 }))
    })
  },
})
