import type { IStoreModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  createProductsWorkflow,
  createSalesChannelsWorkflow,
  createStockLocationsWorkflow,
} from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { seedAccessRolesWorkflow } from "@waylo-commerce/access-control/workflows"
import { listStaleImportIds } from "@waylo-commerce/import/import/stale-imports"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(90 * 1000)

type ErrorResponse = { status: number; data: { message: string; type?: string } }
type MeBody = { access: { user_id: string } }
type ImportBody = {
  id: string
  status: string
  columns: string[]
  mapping: Record<string, string | string[] | null>
  missing_fields: string[]
  counts: Record<string, number>
}
type ProductRow = {
  id: string
  handle: string | null
  action: string
  reason: string | null
  product_id: string | null
  rows: number[]
}

const SHOPIFY = [
  "Handle,Title,Body (HTML),Option1 Name,Option1 Value,Variant SKU,Variant Price,Variant Inventory Qty,Image Src,Gift Card,Status",
  'classic-tee,Classic Tee,"<p>Soft</p>",Size,S,TEE-S,19.99,5,https://cdn.example.com/a.jpg,FALSE,active',
  "classic-tee,,,,M,TEE-M,21.99,0,,,",
  "poster,Poster,,Title,Default Title,POSTER-1,9.00,,,FALSE,draft",
  "card,Gift Card,,Denomination,10,CARD-10,10,,,TRUE,active",
  "mug,Mug,,Title,Default Title,MUG-1,twelve,,,FALSE,active",
].join("\n")

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let admin: Record<string, string>
    let salesChannelId: string
    let stockLocationId: string

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response,
      )

    const upload = (csv: string | Buffer, fields: Record<string, string> = {}) => {
      const form = new FormData()
      form.append("file", new Blob([typeof csv === "string" ? csv : new Uint8Array(csv)]), "products_export.csv")
      const values: Record<string, string> = {
        platform: "shopify",
        currency_code: "usd",
        sales_channel_id: salesChannelId,
        stock_location_id: stockLocationId,
        ...fields,
      }
      for (const [key, value] of Object.entries(values)) {
        form.append(key, value)
      }
      return api.post("/admin/imports", form, { headers: admin })
    }

    beforeAll(() => {
      api.interceptors.response.use(undefined, (error: { response?: ErrorResponse }) => {
        const response = { status: error.response?.status ?? 0, data: error.response?.data ?? { message: "" } }
        return Promise.reject(Object.assign(new Error(`${response.status} ${JSON.stringify(response.data)}`), { response }))
      })
    })

    beforeEach(async () => {
      const container = getContainer()
      admin = await createAdminHeaders(container)
      const me: MeBody = (await api.get("/admin/access-control/me", { headers: admin })).data
      await seedAccessRolesWorkflow(container).run({ input: { user_ids: [me.access.user_id] } })

      const stores = container.resolve<IStoreModuleService>(Modules.STORE)
      const [store] = await stores.listStores({}, { take: 1 })
      await stores.updateStores(store.id, { supported_currencies: [{ currency_code: "usd", is_default: true }] })
      const {
        result: [channel],
      } = await createSalesChannelsWorkflow(container).run({ input: { salesChannelsData: [{ name: "Web" }] } })
      salesChannelId = channel.id
      const {
        result: [location],
      } = await createStockLocationsWorkflow(container).run({ input: { locations: [{ name: "Warehouse" }] } })
      stockLocationId = location.id
    })

    it("previews a Shopify export, matching an existing product by SKU", async () => {
      const {
        result: [existing],
      } = await createProductsWorkflow(getContainer()).run({
        input: {
          products: [
            {
              title: "Old Tee",
              handle: "old-tee",
              options: [{ title: "Size", values: ["S"] }],
              variants: [{ title: "S", sku: "TEE-S", options: { Size: "S" }, prices: [] }],
            },
          ],
        },
      })

      const { status, data } = await upload(SHOPIFY)
      const created: ImportBody = data.import

      expect(status).toBe(201)
      expect(created).toMatchObject({
        status: "previewed",
        missing_fields: [],
        counts: { total: 4, create: 1, update: 1, skip: 1, error: 1, created: 0 },
      })
      expect(created.mapping).toMatchObject({ handle: "Handle", price: "Variant Price", sku: "Variant SKU" })

      const { data: list } = await api.get(`/admin/imports/${created.id}/products`, { headers: admin })
      const rows: ProductRow[] = list.import_products
      expect(rows.map(({ handle, action }) => [handle, action])).toEqual([
        ["classic-tee", "update"],
        ["poster", "create"],
        ["card", "skip"],
        ["mug", "error"],
      ])
      expect(rows[0]).toMatchObject({ product_id: existing.id, rows: [2, 3], min_price: 19.99, max_price: 21.99 })
      expect(rows[3].reason).toBe('Price is not a number: "twelve"')

      const { data: errors } = await api.get(`/admin/imports/${created.id}/products?action[]=error`, {
        headers: admin,
      })
      expect(errors.count).toBe(1)

      const { data: detail } = await api.get(`/admin/imports/${created.id}/products/${rows[0].id}`, {
        headers: admin,
      })
      expect(detail.import_product).toMatchObject({ id: rows[0].id, handle: "classic-tee", action: "update" })
      expect(detail.import_product.data).toMatchObject({
        title: "Classic Tee",
        options: [{ title: "Size", values: ["S", "M"] }],
        images: ["https://cdn.example.com/a.jpg"],
      })
      expect(
        detail.import_product.data.variants.map(({ sku, price }: { sku: string; price: number }) => [sku, price]),
      ).toEqual([
        ["TEE-S", 19.99],
        ["TEE-M", 21.99],
      ])

      const { data: unread } = await api.get(`/admin/imports/${created.id}/products/${rows[3].id}`, {
        headers: admin,
      })
      expect(unread.import_product).toMatchObject({ action: "error", data: null })

      const missing = await fail(api.get(`/admin/imports/${created.id}/products/impp_missing`, { headers: admin }))
      expect(missing.status).toBe(404)

      const { data: removed } = await api.post(
        `/admin/imports/${created.id}/products/remove`,
        { ids: [rows[1].id, "impp_missing"] },
        { headers: admin },
      )
      expect(removed.removed).toEqual([rows[1].id])
      expect(removed.import.counts).toMatchObject({ total: 3, create: 0, update: 1, skip: 1, error: 1 })
      const { data: remaining } = await api.get(`/admin/imports/${created.id}/products`, { headers: admin })
      expect(remaining.import_products.map(({ handle }: ProductRow) => handle)).toEqual(["classic-tee", "card", "mug"])
    })

    it("waits for a mapping, then previews the stored file with it", async () => {
      const renamed = SHOPIFY.replace("Variant Price", "Price (USD)")

      const { data } = await upload(renamed)
      const waiting: ImportBody = data.import
      expect(waiting).toMatchObject({ status: "mapping", missing_fields: ["price"], counts: { total: 0 } })
      expect(waiting.columns).toContain("Price (USD)")
      const early = await fail(
        api.post(`/admin/imports/${waiting.id}/products/remove`, { ids: ["impp_any"] }, { headers: admin }),
      )
      expect(early).toMatchObject({
        status: 400,
        data: { message: "Products can only be removed before the import runs" },
      })

      const { data: mapped } = await api.post(
        `/admin/imports/${waiting.id}/mapping`,
        { mapping: { price: "Price (USD)" } },
        { headers: admin },
      )
      expect(mapped.import).toMatchObject({ status: "previewed", missing_fields: [], counts: { total: 4 } })

      const unknown = await fail(
        api.post(`/admin/imports/${waiting.id}/mapping`, { mapping: { price: "Cost" } }, { headers: admin }),
      )
      expect(unknown).toMatchObject({ status: 400, data: { message: 'The file has no column named "Cost"' } })
    })

    it("refuses files and settings it can't use", async () => {
      expect(await fail(upload(SHOPIFY, { currency_code: "eur" }))).toMatchObject({
        status: 400,
        data: { message: "The store doesn't sell in EUR" },
      })
      expect(await fail(upload(Buffer.from([0x48, 0x0a, 0xe9, 0x0a])))).toMatchObject({
        status: 400,
        data: { type: "invalid_data" },
      })
      expect(await fail(upload(SHOPIFY, { mapping: "{not json" }))).toMatchObject({ status: 400 })
      expect(await fail(upload(SHOPIFY, { image_base_url: "http://old-store.example.com/" }))).toMatchObject({ status: 400 })
    })

    it("lists formats, serves the template and deletes an import", async () => {
      const { data: formats } = await api.get("/admin/imports/formats", { headers: admin })
      expect(formats.formats.map(({ platform }: { platform: string }) => platform)).toEqual([
        "shopify",
        "bigcommerce",
        "magento",
        "woocommerce",
        "wix",
        "opencart",
        "waylo",
      ])
      const fieldKeys = formats.formats.flatMap(({ fields }: { fields: Record<string, unknown>[] }) =>
        fields.flatMap((field) => Object.keys(field)),
      )
      expect(fieldKeys).not.toContain("matches")

      const template = await api.get("/admin/imports/template", { headers: admin })
      expect(template.headers["content-type"]).toContain("text/csv")
      expect(String(template.data).split("\n")[0]).toMatch(/^Handle,Title,Description/)

      const { data } = await upload(SHOPIFY)
      const id: string = data.import.id
      const { data: listed } = await api.get("/admin/imports?platform[]=shopify", { headers: admin })
      expect(listed.imports.map(({ id: listedId }: { id: string }) => listedId)).toContain(id)

      const { data: deleted } = await api.delete(`/admin/imports/${id}`, { headers: admin })
      expect(deleted).toEqual({ id, object: "import", deleted: true })
      expect(await fail(api.get(`/admin/imports/${id}`, { headers: admin }))).toMatchObject({ status: 404 })

      const { data: files } = await getContainer()
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "import_file", fields: ["id"], filters: { import_id: id }, withDeleted: true })
      expect(files).toEqual([])
    })

    it("joins image paths to the old store's image address", async () => {
      const magento = [
        "sku,product_type,name,price,qty,base_image",
        "TOP-1,simple,Top,58,3,/t/o/top.jpg",
      ].join("\n")

      const { data } = await upload(magento, {
        platform: "magento",
        image_base_url: "https://old-store.example.com/media/catalog/product/",
      })
      expect(data.import).toMatchObject({
        status: "previewed",
        image_base_url: "https://old-store.example.com/media/catalog/product/",
        counts: { create: 1 },
      })
      const { data: rows } = await api.get(`/admin/imports/${data.import.id}/products`, { headers: admin })
      expect(rows.import_products[0]).toMatchObject({ image_count: 1, warnings: [] })
    })

    it("finds imports left unconfirmed for 7 days", async () => {
      const { data } = await upload(SHOPIFY)
      const id: string = data.import.id
      const container = getContainer()

      expect(await listStaleImportIds(container, new Date())).not.toContain(id)
      const inEightDays = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000)
      expect(await listStaleImportIds(container, inEightDays)).toContain(id)
    })
  },
})
