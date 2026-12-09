import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import { createCheckoutFixture } from "../helpers/checkout-fixture"

jest.setTimeout(60 * 1000)

type ToolResult = {
  isError?: boolean
  structuredContent: Record<string, unknown>
}
type RpcResponse<T> = { jsonrpc: "2.0"; id: number; result?: T; error?: { message: string } }
type ErrorResponse = { status: number }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let admin: Record<string, string>
    let key: Record<string, string>
    let fixture: Awaited<ReturnType<typeof createCheckoutFixture>>

    beforeEach(async () => {
      const container = getContainer()
      admin = await createAdminHeaders(container)
      fixture = await createCheckoutFixture(container)
      const created = await api.post(
        "/admin/api-keys",
        { title: "MCP", type: "secret" },
        { headers: admin },
      )
      key = { authorization: `Basic ${created.data.api_key.token}` }
    })

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response,
      )

    let rpcId = 0
    const rpc = async <T>(
      method: string,
      params: Record<string, unknown>,
      headers: Record<string, string> = key,
    ): Promise<T> => {
      rpcId += 1
      const response = await api.post(
        "/mcp",
        { jsonrpc: "2.0", id: rpcId, method, params },
        {
          headers: {
            ...headers,
            accept: "application/json, text/event-stream",
            "content-type": "application/json",
          },
        },
      )
      const body: RpcResponse<T> = response.data
      if (!body.result) {
        throw new Error(body.error?.message ?? "no result")
      }
      return body.result
    }

    const callTool = (name: string, args: Record<string, unknown>) =>
      rpc<ToolResult>("tools/call", { name, arguments: args })

    const allowWrites = () =>
      api.post("/admin/mcp/settings", { settings: { allow_writes: true } }, { headers: admin })

    it("refuses requests without a secret API key", async () => {
      const body = { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }
      const none = await fail(api.post("/mcp", body))
      const bad = await fail(
        api.post("/mcp", body, { headers: { authorization: "Basic sk_not_a_key" } }),
      )
      const publishable = await fail(
        api.post("/mcp", body, {
          headers: { authorization: `Basic ${fixture.publishableKey}` },
        }),
      )
      const session = await fail(api.post("/mcp", body, { headers: admin }))

      expect([none.status, bad.status, publishable.status, session.status]).toEqual([
        401, 401, 401, 401,
      ])
    })

    it("lists the three tools", async () => {
      const result = await rpc<{ tools: { name: string }[] }>("tools/list", {})

      expect(result.tools.map((tool) => tool.name).sort()).toEqual([
        "call_admin_api",
        "call_store_api",
        "search_api",
      ])
    })

    it("searches native and Waylo Commerce routes", async () => {
      const companies = await callTool("search_api", { query: "list companies", api: "admin" })
      const products = await callTool("search_api", { query: "list products", api: "admin" })
      expect(companies.structuredContent.operations).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: "/admin/companies", source: "waylo" })]),
      )
      expect(products.structuredContent.operations).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: "/admin/products", source: "core" })]),
      )
    })

    it("reads admin routes with the key", async () => {
      const result = await callTool("call_admin_api", {
        method: "GET",
        path: "/admin/products",
        query: { fields: "id,title" },
      })

      expect(result.isError).toBeUndefined()
      expect(result.structuredContent).toMatchObject({
        status: 200,
        body: { products: [expect.objectContaining({ title: "Shop towel" })] },
      })
    })

    it("refuses writes until the setting allows them", async () => {
      const company = { name: "Northwind Supply", email: "buying@northwind.example" }
      const refused = await callTool("call_admin_api", {
        method: "POST",
        path: "/admin/companies",
        body: company,
      })

      expect(refused).toMatchObject({
        isError: true,
        structuredContent: { code: "writes_disabled" },
      })

      await allowWrites()
      const created = await callTool("call_admin_api", {
        method: "POST",
        path: "/admin/companies",
        body: company,
      })

      expect(created.structuredContent).toMatchObject({
        status: 201,
        body: { company: { name: "Northwind Supply" } },
      })
    })

    it("only makes the allowed writes, even with writes on", async () => {
      await allowWrites()
      const promotion = await callTool("call_admin_api", {
        method: "POST",
        path: "/admin/Promotions",
        body: { code: "FREE", type: "standard" },
      })
      const override = await callTool("call_admin_api", {
        method: "POST",
        path: "/admin/companies",
        body: {
          name: "Contoso",
          email: "buying@contoso.example",
          settings_override: { "approval.enabled": false },
        },
      })

      for (const result of [promotion, override]) {
        expect(result).toMatchObject({
          isError: true,
          structuredContent: { code: "write_not_allowed" },
        })
      }
    })

    it("never reads invites, keys or notifications, whatever the case", async () => {
      const result = await callTool("call_admin_api", { method: "GET", path: "/admin/Invites" })

      expect(result.structuredContent).toMatchObject({ code: "read_not_allowed" })
    })

    it("keeps a secret API key from turning on writes", async () => {
      const direct = await fail(
        api.post("/admin/mcp/settings", { settings: { allow_writes: true } }, { headers: key }),
      )
      const throughMcp = await callTool("call_admin_api", {
        method: "GET",
        path: "/admin/mcp/settings",
      })

      expect(direct.status).toBe(403)
      expect(throughMcp.structuredContent).toMatchObject({
        status: 200,
        body: { settings: { allow_writes: false } },
      })
    })

    it("updates draft products only", async () => {
      await allowWrites()
      const created = await callTool("call_admin_api", {
        method: "POST",
        path: "/admin/products",
        body: { title: "Shop rag", options: [{ title: "Size", values: ["One"] }] },
      })
      const draft = created.structuredContent.body as { product: { id: string; status: string } }
      const updated = await callTool("call_admin_api", {
        method: "POST",
        path: `/admin/products/${draft.product.id}`,
        body: { description: "Lint-free" },
      })
      const [towel] = (await api.get("/admin/products?fields=id&q=towel", { headers: admin })).data
        .products as { id: string }[]
      const published = await callTool("call_admin_api", {
        method: "POST",
        path: `/admin/products/${towel.id}`,
        body: { description: "Changed" },
      })

      expect(draft.product.status).toBe("draft")
      expect(updated.structuredContent).toMatchObject({ status: 200 })
      expect(published.structuredContent).toMatchObject({ code: "write_not_allowed" })

      await api.post(
        `/admin/products/${draft.product.id}/variants`,
        {
          title: "One",
          options: { Size: "One" },
          prices: [{ amount: 5, currency_code: "usd" }],
        },
        { headers: admin },
      )
      const withVariant = await callTool("call_admin_api", {
        method: "POST",
        path: `/admin/products/${draft.product.id}`,
        body: { description: "Now with a variant" },
      })
      const missing = await callTool("call_admin_api", {
        method: "POST",
        path: "/admin/products/prod_missing",
        body: { description: "Nope" },
      })

      expect(withVariant.structuredContent).toMatchObject({ code: "write_not_allowed" })
      expect(missing).toMatchObject({ isError: true, structuredContent: { status: 404 } })
    })

    it("passes route errors back as tool errors", async () => {
      const result = await callTool("call_admin_api", {
        method: "GET",
        path: "/admin/companies/comp_missing",
      })

      expect(result).toMatchObject({ isError: true, structuredContent: { status: 404 } })
    })

    it("refuses paths outside the API", async () => {
      const result = await callTool("call_admin_api", {
        method: "GET",
        path: "/admin/../auth/user/emailpass",
      })

      expect(result.structuredContent).toMatchObject({ code: "invalid_path" })
    })

    it("reads store routes as a guest", async () => {
      const result = await callTool("call_store_api", {
        method: "GET",
        path: "/store/products",
        query: { fields: "id,title" },
        publishable_api_key: fixture.publishableKey,
      })

      expect(result.structuredContent).toMatchObject({
        status: 200,
        body: { products: [expect.objectContaining({ title: "Shop towel" })] },
      })
    })

    it("uses the store's oldest publishable key when none is given", async () => {
      const result = await callTool("call_store_api", { method: "GET", path: "/store/regions" })

      expect(result.structuredContent).toMatchObject({ status: 200 })
    })

    it("answers 405 to GET, since the transport is stateless", async () => {
      const response = await fail(api.get("/mcp", { headers: key }))

      expect(response.status).toBe(405)
    })
  },
})
