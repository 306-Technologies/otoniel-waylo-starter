import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(60 * 1000)

type ErrorResponse = { status: number; data: { message: string } }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>

    beforeEach(async () => {
      headers = await createAdminHeaders(getContainer())
    })

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response,
      )

    const update = (settings: Record<string, unknown>) =>
      api.post("/admin/b2b-settings", { settings }, { headers })

    it("returns every setting with defaults", async () => {
      const response = await api.get("/admin/b2b-settings", { headers })

      expect(response.data.settings).toMatchObject({
        "quote.enabled": true,
        "mcp.allow_writes": false,
      })
    })

    it("changes the settings sent and keeps the rest", async () => {
      await update({ "quote.validity_days": 14 })
      const response = await update({ "quote.enabled": false })

      expect(response.data.settings).toMatchObject({
        "quote.enabled": false,
        "quote.validity_days": 14,
        "approval.enabled": false,
      })
    })

    it("refuses unknown keys, bad values and an empty update", async () => {
      const unknown = await fail(update({ "quote.colour": "red" }))
      const bad = await fail(update({ "quote.validity_days": -1 }))
      const empty = await fail(update({}))

      expect([unknown.status, bad.status, empty.status]).toEqual([400, 400, 400])
    })

    it("leaves mcp.allow_writes to the MCP settings route", async () => {
      const response = await fail(update({ "mcp.allow_writes": true }))

      expect(response.status).toBe(400)
    })
  },
})
