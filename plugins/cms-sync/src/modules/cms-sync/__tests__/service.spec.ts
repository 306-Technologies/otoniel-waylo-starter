import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { CMS_SYNC_MODULE } from ".."
import { recordItems, undoRecordItems } from "../../../cms-sync/record-items"
import CmsSyncItem from "../models/cms-sync-item"
import CmsSyncRun from "../models/cms-sync-run"
import type CmsSyncModuleService from "../service"

jest.setTimeout(60 * 1000)

const t0 = new Date("2026-11-12T10:00:00.000Z")
const t1 = new Date("2026-11-12T10:01:00.000Z")
const t2 = new Date("2026-11-12T10:02:00.000Z")

moduleIntegrationTestRunner<CmsSyncModuleService>({
  moduleName: CMS_SYNC_MODULE,
  moduleModels: [CmsSyncItem, CmsSyncRun],
  resolve: "./src/modules/cms-sync",
  testSuite: ({ service }) => {
    const item = async (medusa_id: string) => {
      const [row] = await service.listCmsSyncItems({ medusa_id })
      return row
    }

    describe("recording items", () => {
      it("creates one item per record and resets it on the next change", async () => {
        const first = await recordItems(
          service,
          [
            { entity: "product", medusa_id: "prod_01" },
            { entity: "product", medusa_id: "prod_01" },
          ],
          { now: t0 },
        )
        expect(first.created_ids).toHaveLength(1)
        await service.updateCmsSyncItems({
          id: first.item_ids[0],
          status: "failed",
          attempts: 8,
          last_error: "nope",
        })

        const second = await recordItems(
          service,
          [{ entity: "product", medusa_id: "prod_01" }],
          { now: t1 },
        )
        expect(second.item_ids).toEqual(first.item_ids)
        expect(second.created_ids).toEqual([])
        expect(second.previous[0]).toMatchObject({
          status: "failed",
          attempts: 8,
        })
        expect(await item("prod_01")).toMatchObject({
          status: "pending",
          attempts: 0,
          last_error: null,
          requested_at: t1,
        })
      })

      it("leaves queued items alone with keepQueued", async () => {
        await recordItems(
          service,
          [{ entity: "category", medusa_id: "pcat_01" }],
          {
            now: t0,
          },
        )
        const [row] = await service.listCmsSyncItems({ medusa_id: "pcat_01" })
        await service.updateCmsSyncItems({
          id: row.id,
          status: "retrying",
          attempts: 3,
        })
        const again = await recordItems(
          service,
          [{ entity: "category", medusa_id: "pcat_01" }],
          { now: t1, keepQueued: true },
        )
        expect(again.item_ids).toEqual([])
        expect(await item("pcat_01")).toMatchObject({
          status: "retrying",
          attempts: 3,
        })
      })

      it("resets an item another recorder created at the same time", async () => {
        const keys = [{ entity: "collection" as const, medusa_id: "pcol_01" }]
        const [a, b] = await Promise.all([
          recordItems(service, keys, { now: t0 }),
          recordItems(service, keys, { now: t1 }),
        ])
        expect(a.item_ids).toEqual(b.item_ids)
        expect(
          await service.listCmsSyncItems({ medusa_id: "pcol_01" }),
        ).toHaveLength(1)
      })

      it("undoes only what no newer change has touched", async () => {
        await recordItems(
          service,
          [{ entity: "product", medusa_id: "prod_02" }],
          { now: t0 },
        )
        const recorded = await recordItems(
          service,
          [
            { entity: "product", medusa_id: "prod_02" },
            { entity: "product", medusa_id: "prod_03" },
            { entity: "product", medusa_id: "prod_04" },
          ],
          { now: t1 },
        )
        // A live change lands on prod_04 before the workflow rolls back.
        await recordItems(
          service,
          [{ entity: "product", medusa_id: "prod_04" }],
          { now: t2 },
        )

        await undoRecordItems(service, recorded)
        expect(await item("prod_02")).toMatchObject({ requested_at: t0 })
        expect(await item("prod_03")).toBeUndefined()
        expect(await item("prod_04")).toMatchObject({ requested_at: t2 })
      })
    })

    describe("recording an attempt", () => {
      it("updates only while requested_at is unchanged", async () => {
        const { item_ids } = await recordItems(
          service,
          [{ entity: "product", medusa_id: "prod_05" }],
          { now: t0 },
        )
        const synced = {
          status: "synced" as const,
          attempts: 1,
          last_attempt_at: t1,
        }
        expect(
          await service.updateItemIfUnchanged(item_ids[0], t1, synced),
        ).toBe(false)
        expect(await item("prod_05")).toMatchObject({ status: "pending" })
        expect(
          await service.updateItemIfUnchanged(item_ids[0], t0, synced),
        ).toBe(true)
        expect(await item("prod_05")).toMatchObject({
          status: "synced",
          attempts: 1,
        })
      })
    })

    describe("full sync runs", () => {
      it("allows one running run", async () => {
        const run = { entity: "category" as const, started_at: t0 }
        await service.createCmsSyncRuns(run)
        await expect(service.createCmsSyncRuns(run)).rejects.toThrow(
          "already exists",
        )
        await service.createCmsSyncRuns({ ...run, status: "completed" })
      })
    })
  },
})
