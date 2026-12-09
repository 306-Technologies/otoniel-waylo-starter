import type { CmsClient, CmsDocument } from "../client"
import { CmsError } from "../client"
import type { CatalogReader } from "../query"
import { resolveEvent } from "../resolve-event"
import { sendRecord } from "../send"

const readAt = new Date("2026-11-12T10:00:00.000Z")

type Write = {
  kind: "upsert" | "archive"
  collection: string
  id: string
  body: CmsDocument
}

const fakeClient = (payloadIds: Record<string, number>, fail?: CmsError) => {
  const writes: Write[] = []
  const client: CmsClient = {
    upsert: async (collection, id, body) => {
      if (fail) throw fail
      writes.push({ kind: "upsert", collection, id, body })
    },
    archive: async (collection, id, body) => {
      writes.push({ kind: "archive", collection, id, body })
    },
    payloadIds: async (_collection, ids) =>
      new Map(
        ids.filter((id) => id in payloadIds).map((id) => [id, payloadIds[id]]),
      ),
    listMedusaIds: async () => ({ medusaIds: [], lastId: null }),
  }
  return { client, writes }
}

// Live reads return `live`; reads with deleted rows return `deleted`.
const fakeReader = (
  live: unknown[],
  deleted: unknown[] = live,
): CatalogReader => ({
  rows: async ({ withDeleted }) => (withDeleted ? deleted : live),
})

const product = {
  id: "prod_01",
  handle: "shirt",
  title: "Shirt",
  status: "published",
  categories: [{ id: "pcat_01" }],
  collection: null,
}

describe("sending a record", () => {
  it("upserts a live record with its links as Payload ids", async () => {
    const { client, writes } = fakeClient({ pcat_01: 7 })
    const result = await sendRecord({
      reader: fakeReader([product]),
      client,
      entity: "product",
      medusaId: "prod_01",
      readAt,
    })
    expect(result).toEqual({ ok: true, archived: false })
    expect(writes[0]).toMatchObject({
      kind: "upsert",
      collection: "catalog-products",
      body: {
        categories: [7],
        collection: null,
        archived: false,
        medusaUpdatedAt: readAt.toISOString(),
      },
    })
  })

  it("waits for links the CMS doesn't have, without writing", async () => {
    const { client, writes } = fakeClient({})
    const result = await sendRecord({
      reader: fakeReader([product]),
      client,
      entity: "product",
      medusaId: "prod_01",
      readAt,
    })
    expect(result).toMatchObject({
      ok: false,
      retryable: true,
      missing: [{ entity: "category", medusa_id: "pcat_01" }],
    })
    expect(writes).toEqual([])
  })

  it("archives a deleted record with its deletion time", async () => {
    const { client, writes } = fakeClient({})
    const deletedAt = new Date("2026-11-11T00:00:00.000Z")
    const result = await sendRecord({
      reader: fakeReader([], [{ id: "prod_01", deleted_at: deletedAt }]),
      client,
      entity: "product",
      medusaId: "prod_01",
      readAt,
    })
    expect(result).toEqual({ ok: true, archived: true })
    expect(writes[0]).toMatchObject({
      kind: "archive",
      body: { archived: true, archivedAt: deletedAt.toISOString() },
    })
  })

  it("passes on the CMS's retry decision, and never retries a row of the wrong shape", async () => {
    const down = fakeClient(
      { pcat_01: 7 },
      new CmsError("answered 503", true, 503),
    )
    expect(
      await sendRecord({
        reader: fakeReader([product]),
        client: down.client,
        entity: "product",
        medusaId: "prod_01",
        readAt,
      }),
    ).toMatchObject({ ok: false, retryable: true, error: "answered 503" })

    const { client } = fakeClient({})
    expect(
      await sendRecord({
        reader: fakeReader([{ id: "pcol_01", handle: 3 }]),
        client,
        entity: "collection",
        medusaId: "pcol_01",
        readAt,
      }),
    ).toMatchObject({ ok: false, retryable: false })
  })
})

it("stores only the name of an unexpected error, and hands the error to the log", async () => {
  const logged: Error[] = []
  const { client } = fakeClient({})
  const failing: CatalogReader = {
    rows: async () => {
      throw new Error("duplicate key value (handle)=(secret-handle)")
    },
  }
  const result = await sendRecord({
    reader: failing,
    client,
    entity: "product",
    medusaId: "prod_01",
    readAt,
    onUnexpected: (error) => logged.push(error),
  })
  expect(result).toMatchObject({
    ok: false,
    retryable: true,
    error: "Unexpected error (Error). See the server log.",
  })
  expect(logged[0].message).toContain("secret-handle")
})

describe("resolving events", () => {
  it("queues a record's own event, and a child event's products", async () => {
    const noReads: CatalogReader = {
      rows: async () => {
        throw new Error("not called")
      },
    }
    expect(
      await resolveEvent(noReads, "product-category.deleted", "pcat_01"),
    ).toEqual([{ entity: "category", medusa_id: "pcat_01" }])
    const options: CatalogReader = {
      rows: async ({ entity, withDeleted }) => {
        expect({ entity, withDeleted }).toEqual({
          entity: "product_option",
          withDeleted: true,
        })
        return [
          { id: "opt_01", products: [{ id: "prod_01" }, { id: "prod_02" }] },
        ]
      },
    }
    expect(
      await resolveEvent(options, "product-option.updated", "opt_01"),
    ).toEqual([
      { entity: "product", medusa_id: "prod_01" },
      { entity: "product", medusa_id: "prod_02" },
    ])
    expect(await resolveEvent(noReads, "order.placed", "order_01")).toEqual([])
  })
})
