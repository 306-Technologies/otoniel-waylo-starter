import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createStockLocationsWorkflow } from "@medusajs/medusa/core-flows"
import { writeBasePricesStep } from "@waylo-commerce/data-sync/workflows/sync-variant-prices/steps/write-base-prices"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { seedAccessRolesWorkflow } from "@waylo-commerce/access-control/workflows"
import catalog from "../fixtures/test-catalog.json"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(180 * 1000)

type Summary = { created: number; updated: number; unchanged: number; failed: number }
type ItemResult = {
  source_id: string
  status: string
  id: string | null
  error: { code: string; message: string } | null
  variants?: { source_id: string; id: string }[]
}
type BatchResult = { source_system: string; results: ItemResult[]; summary: Summary }
type MeBody = { access: { user_id: string } }
type ProductRow = {
  id: string
  title: string
  variants: { id: string; sku: string | null; prices: { currency_code: string; amount: number }[] }[]
}
type LevelRow = { stocked_quantity: number; reserved_quantity: number }

type PriceRow = { id: string; currency_code: string; amount: number; price_list_id: string | null }

const failAfterPricesStep = createStep("test-fail-after-prices", async () => {
  throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "Forced failure after the price write")
})

// Writes prices, then fails, so the price write is compensated.
const writePricesThenFailWorkflow = createWorkflow(
  "test-write-prices-then-fail",
  function (input: { price_set_id: string; prices: { currency_code: string; amount: number }[] }) {
    writeBasePricesStep(input)
    failAfterPricesStep()
    return new WorkflowResponse(undefined)
  },
)

const SOURCE = catalog.source_system
const SKUS = catalog.products.flatMap(({ variants }) => variants.map(({ sku }) => sku))

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let admin: Record<string, string>
    let locationId: string

    const sync = async (path: string, items: unknown[]): Promise<BatchResult> =>
      (await api.post(`/admin/data-sync/${path}`, { source_system: SOURCE, items }, { headers: admin })).data

    const stockItems = () =>
      catalog.stock.map(({ source_id, stocked_quantity }) => ({
        source_id,
        levels: [{ location_id: locationId, stocked_quantity }],
      }))

    const loadCatalog = async () => ({
      groups: await sync("customer-groups", catalog.customer_groups),
      products: await sync("products", catalog.products),
      prices: await sync("prices", catalog.prices),
      stock: await sync("inventory-levels", stockItems()),
    })

    const products = async (): Promise<ProductRow[]> => {
      const { data } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({
          entity: "product",
          fields: ["id", "title", "variants.id", "variants.sku", "variants.prices.currency_code", "variants.prices.amount"],
          filters: { variants: { sku: SKUS } },
        })
      const rows: ProductRow[] = data
      return rows
    }

    beforeEach(async () => {
      const container = getContainer()
      admin = await createAdminHeaders(container)
      const me: MeBody = (await api.get("/admin/access-control/me", { headers: admin })).data
      await seedAccessRolesWorkflow(container).run({ input: { user_ids: [me.access.user_id] } })
      const {
        result: [location],
      } = await createStockLocationsWorkflow(container).run({ input: { locations: [{ name: "Test warehouse" }] } })
      locationId = location.id
    })

    it("loads the test catalog, and loading it again changes nothing", async () => {
      const first = await loadCatalog()
      expect(first.groups.summary).toEqual({ created: 2, updated: 0, unchanged: 0, failed: 0 })
      expect(first.products.summary).toEqual({ created: 6, updated: 0, unchanged: 0, failed: 0 })
      expect(first.prices.summary).toEqual({ created: 0, updated: 11, unchanged: 0, failed: 0 })
      expect(first.stock.summary).toEqual({ created: 10, updated: 0, unchanged: 0, failed: 0 })

      const before = await products()
      expect(before).toHaveLength(6)
      const glove = before.find(({ title }) => title === "Nitrile gloves")
      expect(glove?.variants.find(({ sku }) => sku === "TC-GLOVE-L")?.prices).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ currency_code: "usd", amount: 9 }),
          expect.objectContaining({ currency_code: "eur", amount: 8.4 }),
        ]),
      )

      const second = await loadCatalog()
      expect(second.groups.summary).toEqual({ created: 0, updated: 0, unchanged: 2, failed: 0 })
      expect(second.products.summary).toEqual({ created: 0, updated: 0, unchanged: 6, failed: 0 })
      expect(second.prices.summary).toEqual({ created: 0, updated: 0, unchanged: 11, failed: 0 })
      expect(second.stock.summary).toEqual({ created: 0, updated: 0, unchanged: 10, failed: 0 })
      expect(second.products.results.map(({ id }) => id)).toEqual(first.products.results.map(({ id }) => id))

      const after = await products()
      expect(after).toHaveLength(6)
      expect(after.flatMap(({ variants }) => variants).length).toBe(SKUS.length)
    })

    it("updates keep product and variant IDs, add new variants and replace only the listed prices", async () => {
      const first = await loadCatalog()
      const tape = first.products.results.find(({ source_id }) => source_id === "ITEM-TAPE")
      const tapeItem = catalog.products.find(({ source_id }) => source_id === "ITEM-TAPE")
      if (!tape || !tapeItem) throw new Error("ITEM-TAPE is missing from the test catalog")

      const changed = {
        ...tapeItem,
        title: "Packing tape, low noise",
        variants: [
          ...tapeItem.variants,
          { source_id: "ITEM-TAPE-72-B", title: "72 mm / Brown", sku: "TC-TAPE-72-B", options: { Width: "72 mm", Color: "Brown" } },
        ],
      }
      const updated = await sync("products", [changed])
      expect(updated.results[0]).toMatchObject({ status: "updated", id: tape.id })
      const ids = new Map(updated.results[0].variants?.map(({ source_id, id }) => [source_id, id]))
      for (const variant of tape.variants ?? []) {
        expect(ids.get(variant.source_id)).toBe(variant.id)
      }
      expect(ids.get("ITEM-TAPE-72-B")).toEqual(expect.any(String))

      const repriced = await sync("prices", [{ source_id: "ITEM-GLOVE-S", prices: [{ currency_code: "usd", amount: 9.25 }] }])
      expect(repriced.summary.updated).toBe(1)
      const glove = (await products()).find(({ title }) => title === "Nitrile gloves")
      const prices = glove?.variants.find(({ sku }) => sku === "TC-GLOVE-S")?.prices ?? []
      expect(prices).toHaveLength(2)
      expect(prices).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ currency_code: "usd", amount: 9.25 }),
          expect.objectContaining({ currency_code: "eur", amount: 7.9 }),
        ]),
      )
    })

    it("gives each item its own result and leaves reservations alone", async () => {
      await loadCatalog()
      const result = await sync("inventory-levels", [
        { source_id: "ITEM-GLOVE-M", levels: [{ location_id: locationId, stocked_quantity: 10 }] },
        { source_id: "ITEM-UNKNOWN", levels: [{ location_id: locationId, stocked_quantity: 1 }] },
        { source_id: "ITEM-SERVICE-1", levels: [{ location_id: locationId, stocked_quantity: 1 }] },
      ])
      expect(result.results.map(({ status, error }) => [status, error?.code ?? null])).toEqual([
        ["updated", null],
        ["failed", "not_found"],
        ["failed", "invalid_data"],
      ])
      const { data } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({
          entity: "inventory_level",
          fields: ["stocked_quantity", "reserved_quantity"],
          filters: { inventory_item_id: result.results[0].id ?? "", location_id: locationId },
        })
      const levels: LevelRow[] = data
      expect(levels).toEqual([expect.objectContaining({ stocked_quantity: 10, reserved_quantity: 0 })])
    })

    it("undoes a product's earlier writes when a later step fails, without failing the rest of the batch", async () => {
      await loadCatalog()
      const tapeItem = catalog.products.find(({ source_id }) => source_id === "ITEM-TAPE")
      const labelItem = catalog.products.find(({ source_id }) => source_id === "ITEM-LABEL")
      if (!tapeItem || !labelItem) throw new Error("The test catalog is missing a product")
      const clashing = {
        ...tapeItem,
        title: "Packing tape, renamed",
        variants: [
          ...tapeItem.variants,
          { source_id: "ITEM-TAPE-72-B", title: "72 mm / Brown", sku: "TC-GLOVE-S", options: { Width: "72 mm", Color: "Brown" } },
        ],
      }
      const result = await sync("products", [clashing, { ...labelItem, title: "Thermal labels, 4x6" }])
      expect(result.results.map(({ status }) => status)).toEqual(["failed", "updated"])

      const titles = (await products()).map(({ title }) => title)
      expect(titles).toContain("Packing tape")
      expect(titles).not.toContain("Packing tape, renamed")
      expect(titles).toContain("Thermal labels, 4x6")
      expect((await sync("products", [tapeItem])).results[0].status).toBe("unchanged")
    })

    it("needs a signed-in user with data_sync:edit", async () => {
      const status = (request: Promise<unknown>) =>
        request.then(
          () => 200,
          (thrown: { response: { status: number } }) => thrown.response.status,
        )
      const body = { source_system: SOURCE, items: catalog.customer_groups }
      expect(await status(api.post("/admin/data-sync/customer-groups", body))).toBe(401)

      const container = getContainer()
      const staff = await createAdminHeaders(container)
      const staffMe: MeBody = (await api.get("/admin/access-control/me", { headers: staff })).data
      const role: { access_role: { id: string } } = (
        await api.post("/admin/access-control/roles", { name: "Catalog editor", permissions: ["products:view", "products:edit"] }, { headers: admin })
      ).data
      await api.post(`/admin/access-control/users/${staffMe.access.user_id}/roles`, { role_ids: [role.access_role.id] }, { headers: admin })
      expect(await status(api.post("/admin/data-sync/customer-groups", body, { headers: staff }))).toBe(403)
    })

    it("undoes a failed price write without touching other currencies or price list prices", async () => {
      const first = await loadCatalog()
      const variantId = first.prices.results.find(({ source_id }) => source_id === "ITEM-GLOVE-S")?.id
      if (!variantId) throw new Error("ITEM-GLOVE-S has no variant")
      const container = getContainer()
      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const { data: links } = await query.graph({
        entity: "product_variant_price_set",
        fields: ["price_set_id"],
        filters: { variant_id: variantId },
      })
      const linkRows: { price_set_id: string }[] = links
      const priceSetId = linkRows[0].price_set_id
      const pricing = container.resolve(Modules.PRICING)
      await pricing.createPriceLists([
        { title: "Wholesale", description: "Test price list", prices: [{ price_set_id: priceSetId, currency_code: "usd", amount: 5 }] },
      ])
      const pricesNow = async (): Promise<PriceRow[]> =>
        (await pricing.listPrices({ price_set_id: [priceSetId] }, { relations: ["price_list"] })).map((price) => ({
          id: price.id,
          currency_code: price.currency_code ?? "",
          amount: Number(price.amount),
          price_list_id: price.price_list?.id ?? null,
        }))
      const before = await pricesNow()
      expect(before).toHaveLength(3)

      const { errors } = await writePricesThenFailWorkflow(container).run({
        input: { price_set_id: priceSetId, prices: [{ currency_code: "usd", amount: 20 }] },
        throwOnError: false,
      })
      expect(errors).toHaveLength(1)

      const after = await pricesNow()
      expect(after.map(({ id }) => id).sort()).toEqual(before.map(({ id }) => id).sort())
      expect(after).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ currency_code: "usd", amount: 8.5, price_list_id: null }),
          expect.objectContaining({ currency_code: "eur", amount: 7.9, price_list_id: null }),
          expect.objectContaining({ currency_code: "usd", amount: 5, price_list_id: expect.any(String) }),
        ]),
      )
    })

    it("refuses a batch that repeats a source_id", async () => {
      const error = await api
        .post("/admin/data-sync/customer-groups", { source_system: SOURCE, items: [catalog.customer_groups[0], catalog.customer_groups[0]] }, { headers: admin })
        .then(
          () => null,
          (thrown: { response: { status: number } }) => thrown.response,
        )
      expect(error?.status).toBe(400)
    })
  },
})
