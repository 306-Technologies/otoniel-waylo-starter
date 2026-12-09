import assert from "node:assert/strict"
import { test } from "node:test"
import { resolveSlot, type WayloAiClient } from "../src/client.ts"
import { WayloAiKeyError } from "../src/errors.ts"
import { createMockWayloAiClient } from "../src/mock.ts"
import type { SlotContext } from "../src/slots.ts"

const context: SlotContext = {
  placement: "product",
  locale: "en-US",
  country_code: "us",
  buyer_identity_token: null,
  product_id: "prod_1",
}

const catalog = async () => ["prod_1", "prod_2", "prod_3", "prod_4", "prod_5"]
const mock = (key: string) => createMockWayloAiClient({ key, catalog })

test("no key shows the setup state", async () => {
  assert.deepEqual(await resolveSlot({ key: undefined, createClient: mock, context, timeoutMs: 100 }), {
    status: "setup",
  })
})

test("a working key renders products, the same for the same context", async () => {
  const first = await resolveSlot({ key: "wai_test_ok", createClient: mock, context, timeoutMs: 100 })
  const second = await resolveSlot({ key: "wai_test_ok", createClient: mock, context, timeoutMs: 100 })
  assert.equal(first.status, "ready")
  assert.deepEqual(first, second)
  if (first.status === "ready") {
    assert.equal(first.render.product_ids.length, 4)
  }
})

test("a refused key shows an error and alerts once", async () => {
  const alerts: WayloAiKeyError[] = []
  const state = await resolveSlot({
    key: "broken",
    createClient: mock,
    context,
    timeoutMs: 100,
    onKeyError: (error) => alerts.push(error),
  })
  assert.deepEqual(state, { status: "error", reason: "invalid_key" })
  assert.equal(alerts.length, 1)
})

test("an outage or a slow answer shows an error without alerting", async () => {
  let alerted = false
  const onKeyError = () => {
    alerted = true
  }
  assert.deepEqual(
    await resolveSlot({ key: "wai_test_down", createClient: mock, context, timeoutMs: 100, onKeyError }),
    { status: "error", reason: "unavailable" }
  )
  const slow: WayloAiClient = {
    render: () => new Promise(() => {}),
    track: async () => {},
  }
  assert.deepEqual(await resolveSlot({ key: "wai_test_ok", createClient: () => slow, context, timeoutMs: 20, onKeyError }), {
    status: "error",
    reason: "timeout",
  })
  assert.equal(alerted, false)
})
