import { MedusaError } from "@medusajs/framework/utils"
import { contentHash } from "../content-hash"
import { runSyncBatch } from "../run-batch"

describe("contentHash", () => {
  it("ignores key order and undefined fields", () => {
    expect(contentHash({ a: 1, b: [{ c: 2, d: "x" }] })).toBe(contentHash({ b: [{ d: "x", c: 2 }], a: 1, e: undefined }))
  })

  it("changes with any value", () => {
    expect(contentHash({ a: 1 })).not.toBe(contentHash({ a: 2 }))
    expect(contentHash([1, 2])).not.toBe(contentHash([2, 1]))
  })
})

describe("runSyncBatch", () => {
  it("returns one result per item and fails only the item that threw", async () => {
    const failed: string[] = []
    const { results, summary } = await runSyncBatch(
      [{ source_id: "a" }, { source_id: "b" }, { source_id: "c" }, { source_id: "d" }],
      async ({ source_id }) => {
        if (source_id === "b") throw new MedusaError(MedusaError.Types.NOT_FOUND, "No variant has source_id b")
        if (source_id === "c") throw new Error("connection reset")
        return { status: source_id === "a" ? "created" : "unchanged", id: `id_${source_id}` }
      },
      ({ source_id }) => failed.push(source_id),
    )
    expect(results).toEqual([
      { source_id: "a", status: "created", id: "id_a", error: null },
      { source_id: "b", status: "failed", id: null, error: { code: "not_found", message: "No variant has source_id b" } },
      { source_id: "c", status: "failed", id: null, error: { code: "unexpected_state", message: "The item could not be saved" } },
      { source_id: "d", status: "unchanged", id: "id_d", error: null },
    ])
    expect(summary).toEqual({ created: 1, updated: 0, unchanged: 1, failed: 2 })
    expect(failed).toEqual(["b", "c"])
  })
})
