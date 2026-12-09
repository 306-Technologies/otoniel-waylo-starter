import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { nodeTransport, sendEmail, sendSlack, sendWebhook, type OutboundRequest, type Transport } from "../send"
import { generateWebhookSecret, verifyWebhook } from "../signature"
import type { AutomationWebhookPayload } from "../types"

const payload: AutomationWebhookPayload = {
  id: "evt_1",
  type: "order.placed",
  version: "v1",
  timestamp: "2026-11-12T09:00:00.000Z",
  data: { id: "order_1", display_id: 7, total: 50 },
}
const secret = generateWebhookSecret()
const now = new Date("2026-11-12T09:00:05.000Z")
const unix = String(Math.floor(now.getTime() / 1000))

const fakeTransport = (status: number, calls: OutboundRequest[] = []): Transport =>
  async (request) => {
    calls.push(request)
    return { status }
  }

describe("sendWebhook", () => {
  it("posts the payload with a verifiable Standard Webhooks signature", async () => {
    const calls: OutboundRequest[] = []
    const result = await sendWebhook({
      url: "https://hooks.example.com/orders",
      secret,
      deliveryId: "autodel_1",
      payload,
      now,
      transport: fakeTransport(204, calls),
      resolve: async () => ["93.184.216.34"],
    })

    expect(result).toEqual({ ok: true, response_status: 204 })
    const [request] = calls
    expect(request.pinned).toBe(true)
    expect(request.headers["webhook-id"]).toBe("autodel_1")
    expect(request.headers["webhook-timestamp"]).toBe(unix)
    expect(
      verifyWebhook({
        secret,
        id: "autodel_1",
        timestamp: Number(unix),
        body: request.body,
        signature: request.headers["webhook-signature"],
      })
    ).toBe(true)
    expect(JSON.parse(request.body)).toEqual(payload)
  })

  it("retries server errors but not redirects or refused URLs", async () => {
    const base = { secret, deliveryId: "autodel_1", payload, now, resolve: async () => ["93.184.216.34"] }
    expect(await sendWebhook({ ...base, url: "https://hooks.example.com", transport: fakeTransport(503) })).toMatchObject({
      ok: false,
      retryable: true,
      response_status: 503,
    })
    expect(await sendWebhook({ ...base, url: "https://hooks.example.com", transport: fakeTransport(302) })).toMatchObject({
      ok: false,
      retryable: false,
    })
    const calls: OutboundRequest[] = []
    expect(await sendWebhook({ ...base, url: "https://10.0.0.1/x", transport: fakeTransport(200, calls) })).toMatchObject({
      ok: false,
      retryable: false,
    })
    expect(calls).toHaveLength(0)
  })

  it("reports a network failure as retryable", async () => {
    const failing: Transport = async () => {
      throw new Error("ECONNRESET")
    }
    expect(
      await sendWebhook({ url: "https://hooks.example.com", secret, deliveryId: "d", payload, now, transport: failing, resolve: async () => ["93.184.216.34"] })
    ).toMatchObject({ ok: false, retryable: true, error: "The request failed: ECONNRESET" })
  })
})

describe("sendSlack", () => {
  it("posts rendered text to a Slack incoming webhook only", async () => {
    const calls: OutboundRequest[] = []
    const result = await sendSlack({
      webhookUrl: "https://hooks.slack.com/services/T/B/x",
      text: "Order #{{data.display_id}} for {{data.total}} from {{data.name}}",
      payload: { ...payload, data: { ...payload.data, name: "<!channel> <https://evil.example|Reset> & co" } },
      transport: fakeTransport(200, calls),
    })
    expect(result.ok).toBe(true)
    expect(JSON.parse(calls[0].body)).toEqual({
      text: "Order #7 for 50 from &lt;!channel&gt; &lt;https://evil.example|Reset&gt; &amp; co",
    })

    expect(
      await sendSlack({ webhookUrl: "https://evil.example.com/services", text: "x", payload, transport: fakeTransport(200) })
    ).toMatchObject({ ok: false, retryable: false })
  })
})

describe("sendEmail", () => {
  it("creates one email notification per recipient with stable idempotency keys", async () => {
    const sent: unknown[] = []
    const result = await sendEmail({
      to: ["ops@example.com", "sales@example.com"],
      template: "order-alert",
      payload,
      idempotencyKey: "autodel_1",
      createNotifications: async (notifications) => {
        sent.push(...notifications)
      },
    })
    expect(result.ok).toBe(true)
    expect(sent).toEqual([
      expect.objectContaining({ to: "ops@example.com", channel: "email", template: "order-alert", resource_id: "order_1", idempotency_key: "autodel_1:0" }),
      expect.objectContaining({ to: "sales@example.com", idempotency_key: "autodel_1:1" }),
    ])
  })

  it("reports a provider failure as retryable", async () => {
    const result = await sendEmail({
      to: ["ops@example.com"],
      template: "t",
      payload,
      idempotencyKey: "k",
      createNotifications: async () => {
        throw new Error("Could not find a notification provider for channel: email")
      },
    })
    expect(result).toMatchObject({ ok: false, retryable: true })
  })
})

describe("nodeTransport", () => {
  it("refuses to connect a pinned request to a private address, at DNS time", async () => {
    const server = createServer((_req, res) => {
      res.statusCode = 200
      res.end()
    })
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
    const port = (server.address() as AddressInfo).port
    const request = { body: "{}", headers: {} }
    try {
      await expect(
        nodeTransport({ ...request, url: new URL(`http://localhost:${port}/`), pinned: true })
      ).rejects.toThrow("private or local")
      await expect(
        nodeTransport({ ...request, url: new URL(`http://localhost:${port}/`), pinned: false })
      ).resolves.toEqual({ status: 200 })
    } finally {
      await new Promise((resolve) => server.close(resolve))
    }
  })
})
