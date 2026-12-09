import { CmsError, type CmsClient } from "../client"
import { collectRunPage, RECORDS_PAGE_SIZE, type RunState } from "../full-sync"
import type { CatalogReader } from "../query"

const run: RunState = {
  status: "running",
  entity: "category",
  phase: "records",
  cursor: 0,
  started_at: "2026-11-12T10:00:00.000Z",
  finished_at: null,
  last_error: null,
}
const now = new Date("2026-11-12T11:00:00.000Z")

const reader = (
  rows: (args: Parameters<CatalogReader["rows"]>[0]) => unknown[],
) => {
  const calls: Parameters<CatalogReader["rows"]>[0][] = []
  const value: CatalogReader = {
    rows: async (args) => {
      calls.push(args)
      return rows(args)
    },
  }
  return { reader: value, calls }
}

const client = (listMedusaIds: CmsClient["listMedusaIds"]): CmsClient => ({
  upsert: async () => undefined,
  archive: async () => undefined,
  payloadIds: async () => new Map(),
  listMedusaIds,
})

const unusedClient = client(async () => {
  throw new Error("not called")
})

describe("full sync pages", () => {
  it("queues a page of records, deleted ones included, then moves on", async () => {
    const full = Array.from({ length: RECORDS_PAGE_SIZE }, (_, index) => ({
      id: `pcat_${index}`,
    }))
    const first = reader(() => full)
    const page = await collectRunPage(first.reader, unusedClient, run, now)
    expect(first.calls[0]).toMatchObject({
      entity: "product_category",
      withDeleted: true,
      skip: 0,
      take: RECORDS_PAGE_SIZE,
    })
    expect(page.items).toHaveLength(RECORDS_PAGE_SIZE)
    expect(page.next).toMatchObject({
      phase: "records",
      cursor: RECORDS_PAGE_SIZE,
    })

    const last = reader(() => [{ id: "pcat_x" }])
    const end = await collectRunPage(last.reader, unusedClient, page.next, now)
    expect(end.next).toMatchObject({ phase: "sweep", cursor: 0 })
  })

  it("sweeps CMS documents Medusa has no record of, dated with the run's start", async () => {
    const listed: [string, Date, number][] = []
    const cms = client(async (collection, before, afterId) => {
      listed.push([collection, before, afterId])
      return { medusaIds: ["pcat_live", "pcat_gone"], lastId: null }
    })
    const medusa = reader(() => [{ id: "pcat_live" }])
    const page = await collectRunPage(
      medusa.reader,
      cms,
      { ...run, phase: "sweep" },
      now,
    )
    expect(listed).toEqual([
      ["catalog-categories", new Date(run.started_at), 0],
    ])
    expect(medusa.calls[0]).toMatchObject({
      ids: ["pcat_live", "pcat_gone"],
      withDeleted: true,
    })
    expect(page.items).toEqual([{ entity: "category", medusa_id: "pcat_gone" }])
    expect(page.next).toMatchObject({
      entity: "collection",
      phase: "records",
      cursor: 0,
    })
  })

  it("completes after the last entity's sweep", async () => {
    const cms = client(async () => ({ medusaIds: [], lastId: null }))
    const page = await collectRunPage(
      reader(() => []).reader,
      cms,
      { ...run, entity: "product", phase: "sweep" },
      now,
    )
    expect(page.next).toMatchObject({
      status: "completed",
      finished_at: now.toISOString(),
    })
  })

  it("keeps its place on a retryable error and fails on a permanent one", async () => {
    const sweep = { ...run, phase: "sweep" as const, cursor: 42 }
    const down = await collectRunPage(
      reader(() => []).reader,
      client(async () => {
        throw new CmsError("Listing answered 503", true, 503)
      }),
      sweep,
      now,
    )
    expect(down).toEqual({
      items: [],
      next: { ...sweep, last_error: "Listing answered 503" },
    })
    const refused = await collectRunPage(
      reader(() => []).reader,
      client(async () => {
        throw new CmsError("Listing answered 403", false, 403)
      }),
      sweep,
      now,
    )
    expect(refused.next).toMatchObject({ status: "failed", cursor: 42 })
  })
})
