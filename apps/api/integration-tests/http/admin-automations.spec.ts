import { createHmac } from "node:crypto"
import { createServer, type IncomingHttpHeaders, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import type { INotificationModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { seedAccessRolesWorkflow } from "@waylo-commerce/access-control/workflows"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(60 * 1000)

process.env.AUTOMATION_ALLOW_PRIVATE_URLS = "true"

type Received = { headers: IncomingHttpHeaders; body: string }
type ErrorResponse = { status: number; data: { message: string } }
type AutomationBody = {
  automation: {
    id: string
    is_active: boolean
    actions: { id: string; type: string; config: Record<string, unknown> }[]
  }
  secrets: { action_id: string; secret: string }[]
}
type Delivery = {
  id: string
  status: string
  attempts: number
  response_status: number | null
  next_attempt_at: string | null
  last_error: string | null
  attempt_log: { attempt: number; ok: boolean }[]
  payload: { id: string; type: string; data: Record<string, unknown> }
}
type PausedAutomation = { is_active: boolean; paused_at: string | null; paused_reason: string | null }
type MeBody = { access: { user_id: string } }

const signatureOf = (secret: string, headers: IncomingHttpHeaders, body: string): string =>
  `v1,${createHmac("sha256", Buffer.from(secret.replace(/^whsec_/, ""), "base64"))
    .update(`${headers["webhook-id"]}.${headers["webhook-timestamp"]}.${body}`)
    .digest("base64")}`

const waitFor = async <T>(check: () => T | undefined, ms = 10_000): Promise<T> => {
  const end = Date.now() + ms
  for (;;) {
    const value = check()
    if (value !== undefined) {
      return value
    }
    if (Date.now() > end) {
      throw new Error("timed out")
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let superAdmin: Record<string, string>
    let viewer: Record<string, string>
    let server: Server
    let hookUrl: string
    let received: Received[]
    let answer: number

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response
      )

    const createWebhook = async (body: Record<string, unknown> = {}): Promise<AutomationBody> =>
      (
        await api.post(
          "/admin/automations",
          {
            name: "Orders to the ERP",
            event: "customer.created",
            actions: [{ type: "webhook", config: { url: hookUrl } }],
            ...body,
          },
          { headers: superAdmin }
        )
      ).data

    beforeAll(async () => {
      // Axios errors hold circular req/res objects, which Jest can't report.
      api.interceptors.response.use(undefined, (error: { response?: ErrorResponse }) => {
        const response = { status: error.response?.status ?? 0, data: error.response?.data ?? { message: "" } }
        return Promise.reject(Object.assign(new Error(`${response.status} ${JSON.stringify(response.data)}`), { response }))
      })
      server = createServer((req, res) => {
        let body = ""
        req.on("data", (chunk: Buffer) => (body += chunk.toString()))
        req.on("end", () => {
          received.push({ headers: req.headers, body })
          res.statusCode = answer
          res.end()
        })
      })
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
      hookUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/hook`
    })

    afterAll(async () => {
      await new Promise((resolve) => server.close(resolve))
    })

    beforeEach(async () => {
      received = []
      answer = 200
      const container = getContainer()
      superAdmin = await createAdminHeaders(container)
      const me: MeBody = (await api.get("/admin/access-control/me", { headers: superAdmin })).data
      await seedAccessRolesWorkflow(container).run({ input: { user_ids: [me.access.user_id] } })
      viewer = await createAdminHeaders(container)
    })

    it("signs a test delivery with the secret shown once, and never returns it again", async () => {
      const created = await createWebhook()
      const [{ secret }] = created.secrets
      expect(secret).toMatch(/^whsec_/)

      const { deliveries }: { deliveries: Delivery[] } = (
        await api.post(`/admin/automations/${created.automation.id}/send-test`, {}, { headers: superAdmin })
      ).data
      expect(deliveries).toHaveLength(1)
      expect(deliveries[0]).toMatchObject({ status: "delivered", attempts: 1, response_status: 200 })

      const [request] = received
      expect(request.headers["webhook-id"]).toBe(deliveries[0].id)
      expect(request.headers["webhook-signature"]).toBe(signatureOf(secret, request.headers, request.body))
      expect(JSON.parse(request.body)).toMatchObject({ type: "automation.test", version: "v1" })

      const read = JSON.stringify(
        (await api.get(`/admin/automations/${created.automation.id}`, { headers: superAdmin })).data
      )
      expect(read).not.toContain(secret)
      expect(read).not.toContain(hookUrl)
      expect(JSON.stringify((await api.get("/admin/automations", { headers: superAdmin })).data)).not.toContain(secret)
    })

    it("keeps automations from staff without access, and changes to Super Admins", async () => {
      const created = await createWebhook()
      expect((await fail(api.get("/admin/automations", { headers: viewer }))).status).toBe(403)
      expect((await fail(api.get(`/admin/automations/${created.automation.id}/deliveries`, { headers: viewer }))).status).toBe(403)
      expect(
        (await fail(api.post("/admin/automations", { name: "x", event: "order.placed", actions: [] }, { headers: viewer }))).status
      ).toBe(403)
    })

    it("refuses unknown events, unknown condition fields and bad actions", async () => {
      const unknownEvent = await fail(createWebhook({ event: "order.exploded" }))
      expect(unknownEvent.status).toBe(400)

      const unknownField = await fail(
        createWebhook({ conditions: { match: "all", rules: [{ field: "password", operator: "eq", value: "x" }] } })
      )
      expect(unknownField.status).toBe(400)
      expect(unknownField.data.message).toContain("password")

      const badSlack = await fail(
        createWebhook({ actions: [{ type: "slack", config: { webhook_url: "https://evil.example.com/x", text: "hi" } }] })
      )
      expect(badSlack.status).toBe(400)
    })

    it("schedules a retry when the endpoint fails, and a manual retry delivers it", async () => {
      const created = await createWebhook()
      answer = 503
      const { deliveries }: { deliveries: Delivery[] } = (
        await api.post(`/admin/automations/${created.automation.id}/send-test`, {}, { headers: superAdmin })
      ).data
      expect(deliveries[0]).toMatchObject({ status: "retrying", attempts: 1, response_status: 503 })
      expect(deliveries[0].next_attempt_at).not.toBeNull()

      answer = 200
      const { delivery }: { delivery: Delivery } = (
        await api.post(
          `/admin/automations/${created.automation.id}/deliveries/${deliveries[0].id}/retry`,
          {},
          { headers: superAdmin }
        )
      ).data
      expect(delivery).toMatchObject({ status: "delivered", attempts: 2, next_attempt_at: null })
      expect(new Set(received.map((request) => request.headers["webhook-id"])).size).toBe(1)

      const retryAgain = await fail(
        api.post(`/admin/automations/${created.automation.id}/deliveries/${delivery.id}/retry`, {}, { headers: superAdmin })
      )
      expect(retryAgain.status).toBe(400)
    })

    it("rotates a webhook secret", async () => {
      const created = await createWebhook()
      const [{ action_id, secret: old }] = created.secrets
      const { secret }: { secret: { secret: string } } = (
        await api.post(
          `/admin/automations/${created.automation.id}/actions/${action_id}/rotate-secret`,
          {},
          { headers: superAdmin }
        )
      ).data
      expect(secret.secret).not.toBe(old)

      await api.post(`/admin/automations/${created.automation.id}/send-test`, {}, { headers: superAdmin })
      const [request] = received
      expect(request.headers["webhook-signature"]).toBe(signatureOf(secret.secret, request.headers, request.body))
    })

    it("runs on a real event only when its conditions match, with the record in the payload", async () => {
      await createWebhook({
        conditions: { match: "all", rules: [{ field: "email", operator: "contains", value: "vip" }] },
      })
      await api.post("/admin/customers", { email: "plain@example.test" }, { headers: superAdmin })
      await api.post("/admin/customers", { email: "vip@example.test", first_name: "Ada" }, { headers: superAdmin })

      const request = await waitFor(() => received[0])
      const body: Delivery["payload"] = JSON.parse(request.body)
      expect(body.type).toBe("customer.created")
      expect(body.data).toMatchObject({ email: "vip@example.test", first_name: "Ada" })
      await new Promise((resolve) => setTimeout(resolve, 1000))
      expect(received).toHaveLength(1)
    })

    it("keeps an action's URL when an update omits it", async () => {
      const created = await createWebhook()
      const [action] = created.automation.actions
      await api.post(
        `/admin/automations/${created.automation.id}`,
        { name: "Renamed", actions: [{ id: action.id, type: "webhook", config: {} }] },
        { headers: superAdmin }
      )
      const { deliveries }: { deliveries: Delivery[] } = (
        await api.post(`/admin/automations/${created.automation.id}/send-test`, {}, { headers: superAdmin })
      ).data
      expect(deliveries[0].status).toBe("delivered")
      expect(received).toHaveLength(1)
    })

    it("stops queued deliveries once the automation is paused", async () => {
      const created = await createWebhook()
      answer = 503
      await api.post("/admin/customers", { email: "paused@example.test" }, { headers: superAdmin })
      await waitFor(() => received[0])

      let queued: Delivery | undefined
      for (let tries = 0; !queued && tries < 50; tries += 1) {
        const { deliveries }: { deliveries: Delivery[] } = (
          await api.get(`/admin/automations/${created.automation.id}/deliveries`, { headers: superAdmin })
        ).data
        queued = deliveries.find((entry) => entry.status === "retrying")
        if (!queued) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
      }
      if (!queued) {
        throw new Error("no retrying delivery")
      }

      await api.post(`/admin/automations/${created.automation.id}`, { is_active: false }, { headers: superAdmin })
      answer = 200
      const { delivery }: { delivery: Delivery } = (
        await api.post(
          `/admin/automations/${created.automation.id}/deliveries/${queued.id}/retry`,
          {},
          { headers: superAdmin }
        )
      ).data
      expect(delivery.status).toBe("failed")
      expect(received).toHaveLength(1)
    })

    it("pauses after five failed deliveries in a row, alerts staff, and re-queues held deliveries on resume", async () => {
      const created = await createWebhook()
      const id = created.automation.id
      const listDeliveries = async (): Promise<Delivery[]> =>
        (await api.get(`/admin/automations/${id}/deliveries`, { headers: superAdmin })).data.deliveries

      answer = 503
      await api.post("/admin/customers", { email: "held@example.test" }, { headers: superAdmin })
      await waitFor(() => received[0])
      let held: Delivery | undefined
      for (let tries = 0; !held && tries < 50; tries += 1) {
        held = (await listDeliveries()).find((entry) => entry.status === "retrying")
        if (!held) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
      }
      if (!held) {
        throw new Error("no retrying delivery")
      }

      answer = 301
      for (let n = 0; n < 5; n += 1) {
        await api.post("/admin/customers", { email: `down-${n}@example.test` }, { headers: superAdmin })
      }
      let paused: PausedAutomation | undefined
      for (let tries = 0; !paused && tries < 100; tries += 1) {
        const { automation }: { automation: PausedAutomation } = (
          await api.get(`/admin/automations/${id}`, { headers: superAdmin })
        ).data
        paused = automation.is_active ? undefined : automation
        if (!paused) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
      }
      expect(paused?.paused_at).not.toBeNull()
      expect(paused?.paused_reason).toContain("5 deliveries in a row failed")

      const notifications = await getContainer()
        .resolve<INotificationModuleService>(Modules.NOTIFICATION)
        .listNotifications({ channel: "feed" })
      expect(notifications.map((entry) => entry.data?.title)).toContain("Automation paused")

      answer = 200
      const retried: { delivery: Delivery } = (
        await api.post(`/admin/automations/${id}/deliveries/${held.id}/retry`, {}, { headers: superAdmin })
      ).data
      expect(retried.delivery).toMatchObject({ status: "failed", last_error: "The automation is paused." })

      const deliveries = await listDeliveries()
      expect(deliveries).toHaveLength(6)
      for (const delivery of deliveries) {
        expect(delivery.attempt_log).toHaveLength(delivery.attempts)
      }

      const { automation }: { automation: PausedAutomation } = (
        await api.post(`/admin/automations/${id}`, { is_active: true }, { headers: superAdmin })
      ).data
      expect(automation).toMatchObject({ is_active: true, paused_at: null, paused_reason: null })
      const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
      const { data: rows }: { data: { consecutive_failures: number }[] } = await query.graph({
        entity: "automation",
        fields: ["consecutive_failures"],
        filters: { id },
      })
      expect(rows[0].consecutive_failures).toBe(0)

      const requeued = (await listDeliveries()).find((entry) => entry.id === held?.id)
      expect(requeued?.status).toBe("retrying")
      expect(new Date(requeued?.next_attempt_at ?? 0).getTime()).toBeLessThanOrEqual(Date.now())
    })

    it("lists the events and fields conditions can use", async () => {
      const { events }: { events: { name: string; fields: { key: string }[] }[] } = (
        await api.get("/admin/automations/events", { headers: superAdmin })
      ).data
      const order = events.find((event) => event.name === "order.placed")
      expect(order?.fields.map((field) => field.key)).toEqual(expect.arrayContaining(["total", "items.product_id"]))
    })
  },
})
