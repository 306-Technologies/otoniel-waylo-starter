import { createServer, type Server } from "node:http"
import type { MedusaContainer } from "@medusajs/framework/types"
import {
  createCollectionsWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  deleteProductsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { seedAccessRolesWorkflow } from "@waylo-commerce/access-control/workflows"
import { runCmsSyncJob } from "@waylo-commerce/cms-sync/cms-sync/job"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(90 * 1000)

type Doc = Record<string, unknown> & { id: number; medusaId: string }
type Item = {
  id: string
  entity: string
  medusa_id: string
  status: string
  attempts: number
  next_attempt_at: string | null
  last_error: string | null
}
type ErrorResponse = { status: number; data: { message: string; type?: string } }
type MeBody = { access: { user_id: string } }

// A fake of the Payload REST routes the sync uses (docs/specs/content/catalog.md, "Writing").
// Documents per collection, keyed by medusaId, with numeric ids like Payload's Postgres adapter.
const createFakeCms = () => {
  const collections = new Map<string, Map<string, Doc>>()
  const auth: string[] = []
  const state = { nextId: 1, answer: 200, auth }
  const docs = (slug: string): Map<string, Doc> => {
    const existing = collections.get(slug)
    if (existing) return existing
    const created = new Map<string, Doc>()
    collections.set(slug, created)
    return created
  }
  const server = createServer((req, res) => {
    let raw = ""
    req.on("data", (chunk: Buffer) => (raw += chunk.toString()))
    req.on("end", () => {
      state.auth.push(String(req.headers.authorization))
      const url = new URL(req.url ?? "/", "http://cms.test")
      const slug = url.pathname.replace(/^\/api\//, "")
      const params = url.searchParams
      const send = (status: number, body: unknown) => {
        res.statusCode = status
        res.setHeader("Content-Type", "application/json")
        res.end(JSON.stringify(body))
      }
      if (state.answer !== 200) return send(state.answer, { errors: [{ message: "Down" }] })
      const store = docs(slug)
      const body: Record<string, unknown> = raw ? JSON.parse(raw) : {}
      if (req.method === "PATCH") {
        const doc = store.get(params.get("where[medusaId][equals]") ?? "")
        if (doc) Object.assign(doc, body)
        return send(200, { docs: doc ? [{ id: doc.id }] : [] })
      }
      if (req.method === "POST") {
        const medusaId = String(body.medusaId)
        if (store.has(medusaId)) return send(400, { errors: [{ message: "Value must be unique" }] })
        const doc: Doc = { archived: false, ...body, id: state.nextId++, medusaId }
        store.set(medusaId, doc)
        return send(201, { doc: { id: doc.id } })
      }
      const wanted = params.get("where[medusaId][in]")
      if (wanted !== null) {
        const ids = wanted.split(",")
        return send(200, { docs: [...store.values()].filter((doc) => ids.includes(doc.medusaId)) })
      }
      const before = Date.parse(params.get("where[medusaUpdatedAt][less_than]") ?? "")
      const after = Number(params.get("where[id][greater_than]") ?? 0)
      const limit = Number(params.get("limit") ?? 10)
      const matching = [...store.values()]
        .filter(
          (doc) =>
            doc.archived === false &&
            Date.parse(String(doc.medusaUpdatedAt)) < before &&
            doc.id > after
        )
        .sort((a, b) => a.id - b.id)
      return send(200, {
        docs: matching.slice(0, limit).map((doc) => ({ id: doc.id, medusaId: doc.medusaId })),
        hasNextPage: matching.length > limit,
      })
    })
  })
  return { server, state, docs }
}

const waitFor = async <T>(check: () => Promise<T | undefined> | T | undefined, ms = 20_000): Promise<T> => {
  const end = Date.now() + ms
  for (;;) {
    const value = await check()
    if (value !== undefined) return value
    if (Date.now() > end) throw new Error("timed out")
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
}

const cms = createFakeCms()

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let admin: Record<string, string>

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response
      )

    const itemFor = async (medusaId: string): Promise<Item | undefined> => {
      const { data } = await api.get("/admin/cms-sync/items?limit=100", { headers: admin })
      const items: Item[] = data.items
      return items.find((item) => item.medusa_id === medusaId)
    }

    const syncedItem = (medusaId: string) =>
      waitFor(async () => {
        const item = await itemFor(medusaId)
        return item?.status === "synced" ? item : undefined
      })

    const createCatalog = async (container: MedusaContainer, suffix: string) => {
      const {
        result: [category],
      } = await createProductCategoriesWorkflow(container).run({
        input: { product_categories: [{ name: `Tees ${suffix}`, handle: `tees-${suffix}`, is_active: true }] },
      })
      const {
        result: [collection],
      } = await createCollectionsWorkflow(container).run({
        input: { collections: [{ title: `Summer ${suffix}`, handle: `summer-${suffix}` }] },
      })
      await syncedItem(category.id)
      await syncedItem(collection.id)
      const {
        result: [product],
      } = await createProductsWorkflow(container).run({
        input: {
          products: [
            {
              title: `Shirt ${suffix}`,
              handle: `shirt-${suffix}`,
              status: "published",
              category_ids: [category.id],
              collection_id: collection.id,
              options: [{ title: "Size", values: ["M", "L"] }],
              variants: [{ title: "M", sku: `SHIRT-${suffix}-M`, options: { Size: "M" }, prices: [] }],
            },
          ],
        },
      })
      return { category, collection, product }
    }

    beforeAll(async () => {
      api.interceptors.response.use(undefined, (error: { response?: ErrorResponse }) => {
        const response = { status: error.response?.status ?? 0, data: error.response?.data ?? { message: "" } }
        return Promise.reject(Object.assign(new Error(`${response.status} ${JSON.stringify(response.data)}`), { response }))
      })
      await new Promise<void>((resolve) => cms.server.listen(0, "127.0.0.1", resolve))
      const address = cms.server.address()
      if (!address || typeof address === "string") throw new Error("The fake CMS has no port")
      const { port } = address
      // Read on every send, so setting it after the app booted still turns the sync on.
      process.env.CMS_SYNC_URL = `http://127.0.0.1:${port}`
      process.env.CMS_SYNC_API_KEY = "test-sync-key"
    })

    afterAll(async () => {
      delete process.env.CMS_SYNC_URL
      delete process.env.CMS_SYNC_API_KEY
      await new Promise((resolve) => cms.server.close(resolve))
    })

    beforeEach(async () => {
      cms.state.answer = 200
      const container = getContainer()
      admin = await createAdminHeaders(container)
      const me: MeBody = (await api.get("/admin/access-control/me", { headers: admin })).data
      await seedAccessRolesWorkflow(container).run({ input: { user_ids: [me.access.user_id] } })
    })

    it("sends a new product with its options, variants and links, with the sync key", async () => {
      const { category, collection, product } = await createCatalog(getContainer(), "a")
      await syncedItem(product.id)

      const categoryDoc = cms.docs("catalog-categories").get(category.id)
      const collectionDoc = cms.docs("catalog-collections").get(collection.id)
      const doc = cms.docs("catalog-products").get(product.id)
      expect(categoryDoc).toMatchObject({ handle: "tees-a", name: "Tees a", isActive: true, archived: false })
      expect(doc).toMatchObject({
        handle: "shirt-a",
        title: "Shirt a",
        status: "published",
        categories: [categoryDoc?.id],
        collection: collectionDoc?.id,
        archived: false,
        archivedAt: null,
        options: [{ title: "Size", values: expect.arrayContaining([expect.objectContaining({ value: "M" })]) }],
        variants: [expect.objectContaining({ title: "M", sku: "SHIRT-a-M" })],
      })
      expect(Date.parse(String(doc?.medusaUpdatedAt))).toBeLessThanOrEqual(Date.now())
      expect(new Set(cms.state.auth)).toEqual(new Set(["users API-Key test-sync-key"]))
    })

    it("re-sends the product when a variant changes, and archives a deleted product", async () => {
      const container = getContainer()
      const { product } = await createCatalog(container, "b")
      await syncedItem(product.id)
      const variantId = product.variants[0].id

      await updateProductVariantsWorkflow(container).run({
        input: { selector: { id: variantId }, update: { title: "Medium" } },
      })
      await waitFor(() => {
        const doc = cms.docs("catalog-products").get(product.id)
        const variants = doc?.variants
        return Array.isArray(variants) && variants[0]?.title === "Medium" ? true : undefined
      })

      await deleteProductsWorkflow(container).run({ input: { ids: [product.id] } })
      const archived = await waitFor(() => {
        const doc = cms.docs("catalog-products").get(product.id)
        return doc?.archived === true ? doc : undefined
      })
      expect(archived.archivedAt).toEqual(expect.any(String))
      // Medusa-owned fields of the last live write are kept.
      expect(archived.title).toBe("Shirt b")
    })

    it("retries with backoff while the CMS is down, and an admin retry sends it at once", async () => {
      const container = getContainer()
      cms.state.answer = 503
      const {
        result: [collection],
      } = await createCollectionsWorkflow(container).run({
        input: { collections: [{ title: "Winter", handle: "winter" }] },
      })
      const retrying = await waitFor(async () => {
        const item = await itemFor(collection.id)
        return item?.status === "retrying" ? item : undefined
      })
      expect(retrying.attempts).toBe(1)
      expect(Date.parse(String(retrying.next_attempt_at))).toBeGreaterThan(Date.now())
      expect(retrying.last_error).toContain("503")

      const { data: failing } = await api.get("/admin/cms-sync/items?status[]=retrying", { headers: admin })
      expect(failing.items.map((item: Item) => item.id)).toContain(retrying.id)

      cms.state.answer = 200
      const { data } = await api.post(`/admin/cms-sync/items/${retrying.id}/retry`, {}, { headers: admin })
      expect(data.item).toMatchObject({ status: "synced", attempts: 1, last_error: null })
      expect(cms.docs("catalog-collections").get(collection.id)).toMatchObject({ title: "Winter" })

      const missing = await fail(api.post("/admin/cms-sync/items/cmssync_missing/retry", {}, { headers: admin }))
      expect(missing.status).toBe(404)
    })

    it("runs a full sync that queues the catalog and archives CMS documents Medusa doesn't have", async () => {
      const container = getContainer()
      const { product } = await createCatalog(container, "c")
      await syncedItem(product.id)
      // A document for a product removed from Medusa without an event, written before the run.
      cms.docs("catalog-products").set("prod_gone", {
        id: cms.state.nextId++,
        medusaId: "prod_gone",
        title: "Gone",
        archived: false,
        medusaUpdatedAt: "2026-01-01T00:00:00.000Z",
      })
      const before = cms.docs("catalog-products").get(product.id)?.medusaUpdatedAt

      const { data: started } = await api.post("/admin/cms-sync/runs", {}, { headers: admin })
      expect(started.run).toMatchObject({ status: "running", entity: "category", phase: "records", queued: 0 })
      const again = await fail(api.post("/admin/cms-sync/runs", {}, { headers: admin }))
      expect(again.status).toBe(409)

      const done = await waitFor(async () => {
        await runCmsSyncJob(container)
        const { data } = await api.get("/admin/cms-sync", { headers: admin })
        const { status } = data
        return status.run.status === "completed" && status.counts.pending === 0 && status.counts.retrying === 0
          ? status
          : undefined
      }, 60_000)
      expect(done.configured).toBe(true)
      expect(done.run.queued).toBeGreaterThanOrEqual(4)
      expect(done.run.finished_at).toEqual(expect.any(String))

      expect(cms.docs("catalog-products").get("prod_gone")).toMatchObject({ archived: true, title: "Gone" })
      const resent = cms.docs("catalog-products").get(product.id)
      expect(resent?.archived).toBe(false)
      expect(Date.parse(String(resent?.medusaUpdatedAt))).toBeGreaterThan(Date.parse(String(before)))
    })

    it("needs settings_cms_sync to read or start a sync", async () => {
      const container = getContainer()
      const viewer = await createAdminHeaders(container)
      const { data } = await api.get("/admin/cms-sync", { headers: viewer })
      expect(data.status.configured).toBe(true)
      const refused = await fail(api.post("/admin/cms-sync/runs", {}, { headers: viewer }))
      expect(refused.status).toBe(403)
      expect(refused.data.message).toContain("settings_cms_sync:edit")
    })
  },
})
