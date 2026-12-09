import { MAX_ATTEMPTS, nextAttemptAt } from "../backoff"
import { AUTOMATION_EVENTS, sampleData, snapshotFields } from "../events"
import { eventIdFor } from "../payload"
import { renderTemplate } from "../template"

describe("templates", () => {
  it("fills placeholders, joins lists and leaves unknown paths empty", () => {
    const payload = { data: { display_id: 7, items: [{ title: "A" }, { title: "B" }] } }
    expect(renderTemplate("#{{ data.display_id }}: {{data.items.title}}{{data.missing}}", payload)).toBe("#7: A, B")
  })
})

describe("backoff", () => {
  it("spaces retries out, then stops", () => {
    const now = new Date("2026-11-12T00:00:00.000Z")
    expect(nextAttemptAt(1, now)?.toISOString()).toBe("2026-11-12T00:01:00.000Z")
    expect(nextAttemptAt(MAX_ATTEMPTS - 1, now)).not.toBeNull()
    expect(nextAttemptAt(MAX_ATTEMPTS, now)).toBeNull()
  })
})

describe("event catalog", () => {
  it("has unique event names and fields keyed for the snapshot", () => {
    const names = AUTOMATION_EVENTS.map((event) => event.name)
    expect(new Set(names).size).toBe(names.length)
    for (const event of AUTOMATION_EVENTS) {
      expect(snapshotFields(event)).toContain("id")
    }
  })

  it("builds sample data with nested list fields", () => {
    const order = AUTOMATION_EVENTS.find((event) => event.name === "order.placed")
    const data = sampleData(order)
    expect(data.total).toBe(100)
    expect(data.items).toEqual([{ product_id: "sample_product_id", variant_id: "sample_variant_id", quantity: 100 }])
    expect(data.shipping_address).toEqual({ country_code: "sample_country_code" })
  })
})

describe("event ids", () => {
  const fallback = () => "evt_random"
  it("is the same for a redelivered event and differs per record or time", () => {
    const base = { name: "order.placed", recordId: "order_1", emittedAt: "2026-11-12T09:00:00.000Z" }
    expect(eventIdFor(base, fallback)).toBe(eventIdFor({ ...base, emittedAt: new Date(base.emittedAt) }, fallback))
    expect(eventIdFor(base, fallback)).toMatch(/^evt_[0-9a-f]{26}$/)
    expect(eventIdFor({ ...base, recordId: "order_2" }, fallback)).not.toBe(eventIdFor(base, fallback))
    expect(eventIdFor({ ...base, emittedAt: "2026-11-12T09:00:01.000Z" }, fallback)).not.toBe(eventIdFor(base, fallback))
  })

  it("falls back when the emit time is missing or invalid", () => {
    expect(eventIdFor({ name: "order.placed", recordId: "order_1" }, fallback)).toBe("evt_random")
    expect(eventIdFor({ name: "order.placed", recordId: "order_1", emittedAt: "nope" }, fallback)).toBe("evt_random")
  })
})
