import { createServer, type Server } from "node:http"
import type { IInventoryService, IPricingModuleService, IStoreModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { createProductsWorkflow, createSalesChannelsWorkflow, createStockLocationsWorkflow } from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { seedAccessRolesWorkflow } from "@waylo-commerce/access-control/workflows"
import { runImport } from "@waylo-commerce/import/import/run-import"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(120 * 1000)

type ErrorResponse = { status: number; data: { message: string; type?: string } }
type MeBody = { access: { user_id: string } }

const ProductRows = z.array(
  z.object({
    id: z.string(),
    metadata: z.record(z.string(), z.unknown()).nullable(),
    images: z.array(z.object({ url: z.string() })),
    categories: z.array(z.object({ handle: z.string() })),
    tags: z.array(z.object({ value: z.string() })),
    variants: z.array(
      z.object({
        id: z.string(),
        sku: z.string().nullable(),
        prices: z.array(z.object({ currency_code: z.string(), amount: z.coerce.number() })),
      }),
    ),
  }),
)

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex")

const csvFor = (price: string, imageBase: string) =>
  [
    "Handle,Title,Description,Status,SKU,Price,Stock,Option 1 Name,Option 1 Value,Images,Categories,Tags",
    `tee,Tee,Soft,published,TEE-S,${price},5,Size,S,${imageBase}/tee.png,Clothing > Shirts,cotton`,
    `tee,,,,TEE-M,${price},7,Size,M,,,`,
    "mug,Mug,,published,MUG-1,8,,,,,Kitchen,",
  ].join("\n")

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let admin: Record<string, string>
    let salesChannelId: string
    let stockLocationId: string
    let images: Server
    let imageBase: string

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response,
      )

    const upload = async (csv: string): Promise<string> => {
      const form = new FormData()
      form.append("file", new Blob([csv]), "products.csv")
      form.append("platform", "waylo")
      form.append("currency_code", "usd")
      form.append("sales_channel_id", salesChannelId)
      form.append("stock_location_id", stockLocationId)
      const { data } = await api.post("/admin/imports", form, { headers: admin })
      return data.import.id
    }

    const uploadText = (rows: string[]) => upload(rows.join("\n"))

    const runToEnd = async (id: string) => {
      await api.post(`/admin/imports/${id}/confirm`, {}, { headers: admin })
      // The every-minute job can pick the import up too; the lock keeps the two off the same row, as in production.
      await getContainer()
        .resolve(Modules.LOCKING)
        .execute(`import:${id}`, () => runImport(getContainer(), id, 60_000), { timeout: 60 })
      return (await api.get(`/admin/imports/${id}`, { headers: admin })).data.import
    }

    const product = async (handle: string) => {
      const { data } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({
          entity: "product",
          fields: ["id", "metadata", "images.url", "categories.handle", "tags.value", "variants.id", "variants.sku", "variants.prices.currency_code", "variants.prices.amount"],
          filters: { handle },
        })
      return ProductRows.parse(data)[0]
    }

    beforeAll(async () => {
      api.interceptors.response.use(undefined, (error: { response?: ErrorResponse }) => {
        const response = { status: error.response?.status ?? 0, data: error.response?.data ?? { message: "" } }
        return Promise.reject(Object.assign(new Error(`${response.status} ${JSON.stringify(response.data)}`), { response }))
      })
      images = createServer((req, res) => {
        res.writeHead(req.url === "/tee.png" ? 200 : 404, { "content-type": "image/png" }).end(PNG)
      })
      await new Promise<void>((resolve) => images.listen(0, "127.0.0.1", resolve))
      const address = images.address()
      if (!address || typeof address === "string") throw new Error("The image server has no port")
      imageBase = `http://127.0.0.1:${address.port}`
      process.env.IMPORT_ALLOW_PRIVATE_IMAGES = "true"
    })

    afterAll(async () => {
      delete process.env.IMPORT_ALLOW_PRIVATE_IMAGES
      await new Promise((resolve) => images.close(resolve))
    })

    beforeEach(async () => {
      const container = getContainer()
      admin = await createAdminHeaders(container)
      const me: MeBody = (await api.get("/admin/access-control/me", { headers: admin })).data
      await seedAccessRolesWorkflow(container).run({ input: { user_ids: [me.access.user_id] } })
      const stores = container.resolve<IStoreModuleService>(Modules.STORE)
      const [store] = await stores.listStores({}, { take: 1 })
      await stores.updateStores(store.id, {
        supported_currencies: [{ currency_code: "usd", is_default: true }, { currency_code: "eur" }],
      })
      const {
        result: [channel],
      } = await createSalesChannelsWorkflow(container).run({ input: { salesChannelsData: [{ name: "Web" }] } })
      salesChannelId = channel.id
      const {
        result: [location],
      } = await createStockLocationsWorkflow(container).run({ input: { locations: [{ name: "Warehouse" }] } })
      stockLocationId = location.id
    })

    it("imports products with variants, prices, stock, categories and re-hosted images, then updates them in place", async () => {
      const first = await runToEnd(await upload(csvFor("20", imageBase)))
      expect(first).toMatchObject({ status: "completed", counts: { total: 2, created: 2, failed: 0 } })

      const tee = await product("tee")
      expect(tee.variants.map(({ sku }) => sku).sort()).toEqual(["TEE-M", "TEE-S"])
      expect(tee.variants[0].prices).toEqual([expect.objectContaining({ currency_code: "usd", amount: 20 })])
      expect(tee.categories.map(({ handle }) => handle)).toEqual(["shirts"])
      const { data: shirts } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "product_category", fields: ["parent_category.handle"], filters: { handle: "shirts" } })
      expect(shirts[0]).toMatchObject({ parent_category: { handle: "clothing" } })
      expect(tee.tags.map(({ value }) => value)).toEqual(["cotton"])
      expect(tee.images).toHaveLength(1)
      expect(tee.images[0].url).not.toContain(imageBase)
      expect(tee.metadata).toMatchObject({ import_images: { [`${imageBase}/tee.png`]: tee.images[0].url } })

      const { data: levels } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({
          entity: "product_variant",
          fields: ["sku", "inventory_items.inventory.location_levels.stocked_quantity", "inventory_items.inventory.location_levels.location_id"],
          filters: { sku: "TEE-M" },
        })
      expect(JSON.stringify(levels)).toContain(`"stocked_quantity":7`)

      const pricing = getContainer().resolve<IPricingModuleService>(Modules.PRICING)
      const { data: links } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "product_variant_price_set", fields: ["price_set_id"], filters: { variant_id: tee.variants[0].id } })
      await pricing.addPrices([{ priceSetId: links[0].price_set_id, prices: [{ currency_code: "eur", amount: 18 }] }])

      const second = await runToEnd(await upload(csvFor("25", imageBase)))
      expect(second).toMatchObject({ status: "completed", counts: { total: 2, updated: 2, created: 0 } })

      const updated = await product("tee")
      expect(updated.id).toBe(tee.id)
      expect(updated.images).toHaveLength(1)
      const prices = updated.variants.find(({ id }) => id === tee.variants[0].id)?.prices ?? []
      expect(prices).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ currency_code: "usd", amount: 25 }),
          expect.objectContaining({ currency_code: "eur", amount: 18 }),
        ]),
      )
      const { data: all } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "product", fields: ["id"], filters: { handle: ["tee", "mug"] } })
      expect(all).toHaveLength(2)
    })

    it("cancels a running import and refuses a second one at the same time", async () => {
      const id = await upload(csvFor("20", imageBase))
      const other = await upload(csvFor("20", imageBase))
      await api.post(`/admin/imports/${id}/confirm`, {}, { headers: admin })

      expect(await fail(api.post(`/admin/imports/${other}/confirm`, {}, { headers: admin }))).toMatchObject({
        status: 400,
        data: { message: "Another import is running; wait for it to end" },
      })

      const { data } = await api.post(`/admin/imports/${id}/cancel`, {}, { headers: admin })
      expect(data.import).toMatchObject({ status: "canceled", counts: { total: 2, skipped: 2 } })
      expect(await fail(api.post(`/admin/imports/${id}/cancel`, {}, { headers: admin }))).toMatchObject({ status: 400 })
    })

    it("re-imports a product without SKUs in place", async () => {
      const file = ["Handle,Title,Price,Stock", "plain-mug,Plain Mug,8,3"]
      expect(await runToEnd(await uploadText(file))).toMatchObject({ counts: { created: 1 } })
      const second = await runToEnd(await uploadText(["Handle,Title,Price,Stock", "plain-mug,Plain Mug Large,9,4"]))

      expect(second).toMatchObject({ status: "completed", counts: { updated: 1, failed: 0 } })
      const mug = await product("plain-mug")
      expect(mug.variants).toHaveLength(1)
      expect(mug.variants[0].prices).toEqual([expect.objectContaining({ currency_code: "usd", amount: 9 })])
    })

    it("undoes a product's update when a later write fails", async () => {
      const container = getContainer()
      await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: "Original Top",
              handle: "top",
              options: [{ title: "Size", values: ["S", "M"] }],
              variants: [{ title: "S", sku: "TOP-S", options: { Size: "S" }, prices: [{ currency_code: "usd", amount: 10 }] }],
            },
            {
              title: "Other",
              handle: "other",
              options: [{ title: "Size", values: ["S"] }],
              variants: [{ title: "S", sku: "OTHER-S", barcode: "0000000000999", options: { Size: "S" }, prices: [] }],
            },
          ],
        },
      })

      const result = await runToEnd(
        await uploadText([
          "Handle,Title,SKU,Barcode,Price,Option 1 Name,Option 1 Value",
          "top,Renamed Top,TOP-S,,12,Size,S",
          "top,,TOP-M,0000000000999,12,Size,M",
        ]),
      )

      expect(result).toMatchObject({ status: "completed", counts: { failed: 1, updated: 0 } })
      const { data } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "product", fields: ["title", "variants.sku", "variants.prices.amount"], filters: { handle: "top" } })
      expect(data[0]).toMatchObject({ title: "Original Top", variants: [{ sku: "TOP-S", prices: [{ amount: 10 }] }] })
    })

    it("undoes price, images and image map when the stock write fails, and imports them on the next run", async () => {
      const container = getContainer()
      await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: "Original Lamp",
              handle: "lamp",
              options: [{ title: "Default option", values: ["Default option value"] }],
              variants: [
                {
                  title: "Lamp",
                  sku: "LAMP-1",
                  manage_inventory: true,
                  options: { "Default option": "Default option value" },
                  prices: [{ currency_code: "usd", amount: 10 }],
                },
              ],
            },
          ],
        },
      })
      const file = ["Handle,Title,SKU,Price,Stock,Images", `lamp,Renamed Lamp,LAMP-1,15,3,${imageBase}/tee.png`]
      const inventory = container.resolve<IInventoryService>(Modules.INVENTORY)
      const failing = jest.spyOn(inventory, "createInventoryLevels").mockRejectedValueOnce(new Error("inventory is down"))

      const failed = await runToEnd(await uploadText(file))
      failing.mockRestore()

      expect(failed).toMatchObject({ counts: { failed: 1, updated: 0 } })
      const rolledBack = await product("lamp")
      expect(rolledBack).toMatchObject({ images: [] })
      expect(rolledBack.metadata?.import_images).toBeUndefined()
      expect(rolledBack.variants[0].prices).toEqual([expect.objectContaining({ currency_code: "usd", amount: 10 })])
      const { data: titled } = await container
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "product", fields: ["title"], filters: { handle: "lamp" } })
      expect(titled[0]).toMatchObject({ title: "Original Lamp" })

      const retried = await runToEnd(await uploadText(file))
      expect(retried).toMatchObject({ counts: { updated: 1, failed: 0 } })
      const imported = await product("lamp")
      expect(imported.images).toHaveLength(1)
      expect(imported.variants[0].prices).toEqual([expect.objectContaining({ currency_code: "usd", amount: 15 })])
    })
  },
})
