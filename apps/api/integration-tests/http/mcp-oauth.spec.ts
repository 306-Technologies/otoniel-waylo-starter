import { createHash, randomBytes } from "node:crypto"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { seedAccessRolesWorkflow } from "@waylo-commerce/access-control/workflows"
import { createAdminHeaders } from "../helpers/admin-headers"
import { createPublishableKey, signUpCustomer } from "../helpers/customer-auth"

jest.setTimeout(120 * 1000)

type ToolResult = {
  isError?: boolean
  structuredContent: Record<string, unknown>
}
type RpcResponse<T> = { jsonrpc: "2.0"; id: number; result?: T; error?: { message: string } }
type ErrorResponse = {
  status: number
  headers: Record<string, string>
  data: { error?: string; message?: string }
}
type Tokens = { access_token: string; refresh_token: string; expires_in: number; token_type: string }
type Connection = { id: string; client_name: string; endpoint: string }
type Endpoint = "admin" | "store"

const REDIRECT_URI = "http://localhost:4567/callback"

const pkce = () => {
  const verifier = randomBytes(48).toString("base64url")
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") }
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let superAdmin: Record<string, string>
    let publishableKey: string

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response
      )

    const form = (fields: Record<string, string>) => new URLSearchParams(fields).toString()
    const formHeaders = { "content-type": "application/x-www-form-urlencoded" }
    const resource = (endpoint: Endpoint) => `http://localhost/mcp/${endpoint}`

    const registerClient = async () =>
      (
        await api.post("/oauth/register", {
          client_name: "Test client",
          redirect_uris: [REDIRECT_URI],
          token_endpoint_auth_method: "none",
        })
      ).data.client_id as string

    const authorize = async (
      headers: Record<string, string>,
      endpoint: Endpoint,
      clientId: string,
      challenge: string
    ) => {
      const response = await api.post(
        "/oauth/authorize",
        {
          response_type: "code",
          client_id: clientId,
          redirect_uri: REDIRECT_URI,
          code_challenge: challenge,
          code_challenge_method: "S256",
          resource: resource(endpoint),
          state: "xyz",
          decision: "approve",
        },
        { headers: { authorization: headers.authorization } }
      )
      const redirect = new URL(response.data.redirect_to)
      expect(redirect.searchParams.get("state")).toBe("xyz")
      return redirect.searchParams.get("code") ?? ""
    }

    const exchange = (clientId: string, code: string, verifier: string) =>
      api.post(
        "/oauth/token",
        form({
          grant_type: "authorization_code",
          client_id: clientId,
          code,
          code_verifier: verifier,
          redirect_uri: REDIRECT_URI,
        }),
        { headers: formHeaders }
      )

    const refresh = (clientId: string, refreshToken: string) =>
      api.post(
        "/oauth/token",
        form({ grant_type: "refresh_token", client_id: clientId, refresh_token: refreshToken }),
        { headers: formHeaders }
      )

    const signIn = async (headers: Record<string, string>, endpoint: Endpoint) => {
      const clientId = await registerClient()
      const { verifier, challenge } = pkce()
      const code = await authorize(headers, endpoint, clientId, challenge)
      const tokens: Tokens = (await exchange(clientId, code, verifier)).data
      return { clientId, tokens }
    }

    let rpcId = 0
    const rpcRequest = (path: string, token: string, method: string, params: Record<string, unknown>) => {
      rpcId += 1
      return api.post(
        path,
        { jsonrpc: "2.0", id: rpcId, method, params },
        {
          headers: {
            authorization: `Bearer ${token}`,
            accept: "application/json, text/event-stream",
            "content-type": "application/json",
          },
        }
      )
    }
    const rpc = async <T>(path: string, token: string, method: string, params: Record<string, unknown>) => {
      const body: RpcResponse<T> = (await rpcRequest(path, token, method, params)).data
      if (!body.result) {
        throw new Error(body.error?.message ?? "no result")
      }
      return body.result
    }
    const callTool = (endpoint: Endpoint, token: string, name: string, args: Record<string, unknown>) =>
      rpc<ToolResult>(`/mcp/${endpoint}`, token, "tools/call", { name, arguments: args })

    const staffWithPermissions = async (permissions: string[]) => {
      const headers = await createAdminHeaders(getContainer())
      const me = (await api.get("/admin/access-control/me", { headers })).data
      if (permissions.length) {
        const role = (
          await api.post(
            "/admin/access-control/roles",
            { name: `MCP ${permissions.join(" ")} ${Date.now()}`, permissions },
            { headers: superAdmin }
          )
        ).data.access_role
        await api.post(
          `/admin/access-control/users/${me.access.user_id}/roles`,
          { role_ids: [role.id] },
          { headers: superAdmin }
        )
      }
      return headers
    }

    beforeEach(async () => {
      const container = getContainer()
      superAdmin = await createAdminHeaders(container)
      const me = (await api.get("/admin/access-control/me", { headers: superAdmin })).data
      await seedAccessRolesWorkflow(container).run({ input: { user_ids: [me.access.user_id] } })
      publishableKey = await createPublishableKey(container)
    })

    describe("discovery", () => {
      it("publishes the authorization server and resource metadata", async () => {
        const server = (await api.get("/.well-known/oauth-authorization-server")).data
        expect(server).toMatchObject({
          code_challenge_methods_supported: ["S256"],
          grant_types_supported: ["authorization_code", "refresh_token"],
          token_endpoint_auth_methods_supported: ["none"],
        })
        expect(server.registration_endpoint).toMatch(/\/oauth\/register$/)

        const admin = (await api.get("/.well-known/oauth-protected-resource/mcp/admin")).data
        expect(admin.resource).toMatch(/\/mcp\/admin$/)
        expect(admin.authorization_servers).toEqual([server.issuer])
      })

      it("points a client without a token to the sign-in metadata", async () => {
        for (const endpoint of ["admin", "store"] as const) {
          const refused = await fail(
            api.post(`/mcp/${endpoint}`, { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} })
          )
          expect(refused.status).toBe(401)
          expect(refused.headers["www-authenticate"]).toContain(
            `/.well-known/oauth-protected-resource/mcp/${endpoint}`
          )
        }
      })

      it("renders the consent page only for a registered client and redirect URI", async () => {
        const clientId = await registerClient()
        const { challenge } = pkce()
        const query = new URLSearchParams({
          response_type: "code",
          client_id: clientId,
          redirect_uri: REDIRECT_URI,
          code_challenge: challenge,
          code_challenge_method: "S256",
          resource: resource("admin"),
        })
        const page = await api.get(`/oauth/authorize?${query}`)
        expect(page.status).toBe(200)
        expect(page.headers["content-security-policy"]).toContain("frame-ancestors 'none'")
        expect(page.data).toContain("Connect Test client")

        query.set("redirect_uri", "https://elsewhere.example.com/cb")
        const refused = await fail(api.get(`/oauth/authorize?${query}`))
        expect(refused.status).toBe(400)

        query.set("redirect_uri", REDIRECT_URI)
        query.set("resource", "http://localhost/elsewhere")
        const badResource = await fail(api.get(`/oauth/authorize?${query}`))
        expect(badResource.status).toBe(400)
        expect(badResource.headers.location).toBeUndefined()
      })

      it("refuses a redirect URI that isn't https or loopback", async () => {
        const refused = await fail(
          api.post("/oauth/register", { client_name: "Bad", redirect_uris: ["http://example.com/cb"] })
        )
        expect(refused.status).toBe(400)
        expect(refused.data.error).toBe("invalid_client_metadata")
      })
    })

    describe("tokens", () => {
      it("refuses a code with the wrong PKCE verifier, and burns it", async () => {
        const clientId = await registerClient()
        const { verifier, challenge } = pkce()
        const code = await authorize(superAdmin, "admin", clientId, challenge)

        const wrong = await fail(exchange(clientId, code, pkce().verifier))
        expect(wrong.status).toBe(400)
        expect(wrong.data.error).toBe("invalid_grant")

        const retried = await fail(exchange(clientId, code, verifier))
        expect(retried.data.error).toBe("invalid_grant")
      })

      it("revokes the connection when a spent code comes back", async () => {
        const clientId = await registerClient()
        const { verifier, challenge } = pkce()
        const code = await authorize(superAdmin, "admin", clientId, challenge)
        const tokens: Tokens = (await exchange(clientId, code, verifier)).data
        await rpc("/mcp/admin", tokens.access_token, "tools/list", {})

        const replayed = await fail(exchange(clientId, code, verifier))
        expect(replayed.data.error).toBe("invalid_grant")
        const revoked = await fail(rpcRequest("/mcp/admin", tokens.access_token, "tools/list", {}))
        expect(revoked.status).toBe(401)
      })

      it("rotates refresh tokens and revokes the grant when one is reused", async () => {
        const { clientId, tokens } = await signIn(superAdmin, "admin")
        const rotated: Tokens = (await refresh(clientId, tokens.refresh_token)).data
        expect(rotated.refresh_token).not.toBe(tokens.refresh_token)
        await rpc("/mcp/admin", rotated.access_token, "tools/list", {})

        const reused = await fail(refresh(clientId, tokens.refresh_token))
        expect(reused.data.error).toBe("invalid_grant")

        const revoked = await fail(rpcRequest("/mcp/admin", rotated.access_token, "tools/list", {}))
        expect(revoked.status).toBe(401)
        const stale = await fail(refresh(clientId, rotated.refresh_token))
        expect(stale.data.error).toBe("invalid_grant")
      })

      it("binds a token to its endpoint", async () => {
        const staff = await signIn(superAdmin, "admin")
        const buyer = await signUpCustomer(api, publishableKey, `buyer-${Date.now()}@example.test`)
        const customer = await signIn(buyer.headers, "store")

        const adminOnStore = await fail(rpcRequest("/mcp/store", staff.tokens.access_token, "tools/list", {}))
        expect(adminOnStore.status).toBe(401)
        const storeOnAdmin = await fail(rpcRequest("/mcp/admin", customer.tokens.access_token, "tools/list", {}))
        expect(storeOnAdmin.status).toBe(401)
        const oauthOnAlias = await fail(rpcRequest("/mcp", staff.tokens.access_token, "tools/list", {}))
        expect(oauthOnAlias.status).toBe(401)
      })

      it("refuses to sign a buyer in for the staff endpoint", async () => {
        const buyer = await signUpCustomer(api, publishableKey, `buyer-${Date.now()}@example.test`)
        const clientId = await registerClient()
        const refused = await fail(authorize(buyer.headers, "admin", clientId, pkce().challenge))
        expect(refused.status).toBe(401)
      })
    })

    describe("staff", () => {
      it("needs the mcp area to connect, and mcp:edit to make changes", async () => {
        const clientId = await registerClient()
        const viewer = await staffWithPermissions([])
        const noAccess = await fail(authorize(viewer, "admin", clientId, pkce().challenge))
        expect(noAccess.status).toBe(403)

        const reader = await signIn(await staffWithPermissions(["mcp:view"]), "admin")
        const read = await callTool("admin", reader.tokens.access_token, "call_admin_api", {
          method: "GET",
          path: "/admin/companies",
        })
        expect(read.structuredContent.status).toBe(200)
        const write = await callTool("admin", reader.tokens.access_token, "call_admin_api", {
          method: "POST",
          path: "/admin/companies",
          body: { name: "Northwind" },
        })
        expect(write.structuredContent.code).toBe("mcp_read_only")
      })

      it("can only do what the role allows in the dashboard", async () => {
        const editor = await signIn(await staffWithPermissions(["mcp:view", "mcp:edit"]), "admin")
        const refused = await callTool("admin", editor.tokens.access_token, "call_admin_api", {
          method: "POST",
          path: "/admin/companies",
          body: { name: "Northwind" },
        })
        expect(refused.isError).toBe(true)
        expect(refused.structuredContent.status).toBe(403)

        const allowed = await signIn(
          await staffWithPermissions(["mcp:view", "mcp:edit", "companies:view", "companies:edit"]),
          "admin"
        )
        const created = await callTool("admin", allowed.tokens.access_token, "call_admin_api", {
          method: "POST",
          path: "/admin/companies",
          body: { name: "Northwind", email: "buying@northwind.example" },
        })
        expect(created.structuredContent.status).toBe(201)
      })

      it("never touches keys, roles or users, even for a Super Admin", async () => {
        const { tokens } = await signIn(superAdmin, "admin")
        for (const path of ["/admin/api-keys", "/admin/access-control/roles", "/admin/users/user_1"]) {
          const result = await callTool("admin", tokens.access_token, "call_admin_api", {
            method: "POST",
            path,
            body: {},
          })
          expect(result.structuredContent.code).toBe("write_not_allowed")
        }
        const automation = await callTool("admin", tokens.access_token, "call_admin_api", {
          method: "POST",
          path: "/admin/automations",
          body: {},
        })
        expect(automation.structuredContent.code).toBe("write_not_allowed")
        const read = await callTool("admin", tokens.access_token, "call_admin_api", {
          method: "GET",
          path: "/admin/api-keys",
        })
        expect(read.structuredContent.code).toBe("read_not_allowed")
      })

      it("asks for confirmation before a delete, and binds the token to the call", async () => {
        const { tokens } = await signIn(superAdmin, "admin")
        const call = { method: "DELETE", path: "/admin/products/prod_missing" }

        const asked = await callTool("admin", tokens.access_token, "call_admin_api", call)
        expect(asked.isError).toBeFalsy()
        expect(asked.structuredContent.code).toBe("confirmation_required")
        const confirmToken = String(asked.structuredContent.confirm_token)

        const otherCall = await callTool("admin", tokens.access_token, "call_admin_api", {
          ...call,
          path: "/admin/products/prod_other",
          confirm_token: confirmToken,
        })
        expect(otherCall.structuredContent.code).toBe("confirmation_invalid")

        const again = await callTool("admin", tokens.access_token, "call_admin_api", call)
        const token = String(again.structuredContent.confirm_token)
        const ran = await callTool("admin", tokens.access_token, "call_admin_api", { ...call, confirm_token: token })
        expect(ran.structuredContent.code).toBeUndefined()
        expect(ran.structuredContent.status).toEqual(expect.any(Number))

        const replayed = await callTool("admin", tokens.access_token, "call_admin_api", {
          ...call,
          confirm_token: token,
        })
        expect(replayed.structuredContent.code).toBe("confirmation_invalid")
      })

      it("can't skip confirmation with a trailing slash", async () => {
        const { tokens } = await signIn(superAdmin, "admin")
        const asked = await callTool("admin", tokens.access_token, "call_admin_api", {
          method: "POST",
          path: "/admin/payments/pay_missing/refund/",
          body: { amount: 10 },
        })
        expect(asked.structuredContent.code).toBe("confirmation_required")
      })

      it("refuses a confirm token sent with a different body", async () => {
        const { tokens } = await signIn(superAdmin, "admin")
        const call = { method: "POST", path: "/admin/payments/pay_missing/refund", body: { amount: 10 } }
        const asked = await callTool("admin", tokens.access_token, "call_admin_api", call)
        expect(asked.structuredContent.code).toBe("confirmation_required")

        const changed = await callTool("admin", tokens.access_token, "call_admin_api", {
          ...call,
          body: { amount: 10000 },
          confirm_token: String(asked.structuredContent.confirm_token),
        })
        expect(changed.structuredContent.code).toBe("confirmation_invalid")
      })

      it("records every call in the audit list and lets staff revoke their connection", async () => {
        const { tokens } = await signIn(superAdmin, "admin")
        await callTool("admin", tokens.access_token, "search_api", { query: "list companies" })
        await callTool("admin", tokens.access_token, "call_admin_api", { method: "GET", path: "/admin/companies" })

        const audit = (await api.get("/admin/mcp/audit", { headers: superAdmin })).data
        expect(audit.audit_entries.map((entry: { tool: string }) => entry.tool)).toEqual(
          expect.arrayContaining(["search_api", "call_admin_api"])
        )
        expect(audit.audit_entries[0]).toMatchObject({ actor_type: "user", endpoint: "admin" })

        const mine: Connection[] = (await api.get("/admin/mcp/me/connections", { headers: superAdmin })).data
          .connections
        expect(mine[0]).toMatchObject({ client_name: "Test client", endpoint: "admin" })
        await api.delete(`/admin/mcp/me/connections/${mine[0].id}`, { headers: superAdmin })

        const revoked = await fail(rpcRequest("/mcp/admin", tokens.access_token, "tools/list", {}))
        expect(revoked.status).toBe(401)
      })

      it("keeps a secret API key off a person's connections", async () => {
        const key = (
          await api.post("/admin/api-keys", { title: "MCP", type: "secret" }, { headers: superAdmin })
        ).data.api_key.token
        const refused = await fail(
          api.get("/admin/mcp/me/connections", { headers: { authorization: `Basic ${key}` } })
        )
        expect(refused.status).toBe(401)
      })

      it("keeps the audit and everyone's connections to Super Admins", async () => {
        const reader = await staffWithPermissions(["mcp:view", "settings_mcp:view"])
        expect((await fail(api.get("/admin/mcp/audit", { headers: reader }))).status).toBe(403)
        expect((await fail(api.get("/admin/mcp/connections", { headers: reader }))).status).toBe(403)
        expect((await api.get("/admin/mcp/me/connections", { headers: reader })).status).toBe(200)
      })
    })

    describe("buyers", () => {
      it("registers store tools only, and never reaches /admin", async () => {
        const buyer = await signUpCustomer(api, publishableKey, `buyer-${Date.now()}@example.test`)
        const { tokens } = await signIn(buyer.headers, "store")

        const list = await rpc<{ tools: { name: string }[] }>("/mcp/store", tokens.access_token, "tools/list", {})
        expect(list.tools.map((tool) => tool.name).sort()).toEqual(["call_store_api", "search_api"])

        const admin = await callTool("store", tokens.access_token, "call_store_api", {
          method: "GET",
          path: "/admin/orders",
        })
        expect(admin.structuredContent.code).toBe("invalid_path")

        const search = await callTool("store", tokens.access_token, "search_api", { query: "approval requests" })
        const operations = search.structuredContent.operations as { api: string }[]
        expect(operations.length).toBeGreaterThan(0)
        expect(operations.every((operation) => operation.api === "store")).toBe(true)
      })

      it("calls store routes as the signed-in customer", async () => {
        const buyer = await signUpCustomer(api, publishableKey, `buyer-${Date.now()}@example.test`)
        const { tokens } = await signIn(buyer.headers, "store")

        const me = await callTool("store", tokens.access_token, "call_store_api", {
          method: "GET",
          path: "/store/customers/me",
        })
        expect(me.structuredContent.status).toBe(200)
        expect(me.structuredContent.body).toMatchObject({ customer: { id: buyer.customerId } })

        const connections = (await api.get("/store/mcp/connections", { headers: buyer.headers })).data
        expect(connections.connections).toHaveLength(1)
      })

      it("lets a buyer revoke only their own connections", async () => {
        const owner = await signUpCustomer(api, publishableKey, `owner-${Date.now()}@example.test`)
        const other = await signUpCustomer(api, publishableKey, `other-${Date.now()}@example.test`)
        const { tokens } = await signIn(owner.headers, "store")
        const [connection]: Connection[] = (await api.get("/store/mcp/connections", { headers: owner.headers }))
          .data.connections

        const refused = await fail(api.delete(`/store/mcp/connections/${connection.id}`, { headers: other.headers }))
        expect(refused.status).toBe(404)
        await rpc("/mcp/store", tokens.access_token, "tools/list", {})

        await api.delete(`/store/mcp/connections/${connection.id}`, { headers: owner.headers })
        const revoked = await fail(rpcRequest("/mcp/store", tokens.access_token, "tools/list", {}))
        expect(revoked.status).toBe(401)
      })

      it("asks before accepting a quote", async () => {
        const buyer = await signUpCustomer(api, publishableKey, `buyer-${Date.now()}@example.test`)
        const { tokens } = await signIn(buyer.headers, "store")
        const call = { method: "POST", path: "/store/quotes/quo_missing/accept", body: {} }

        const asked = await callTool("store", tokens.access_token, "call_store_api", call)
        expect(asked.structuredContent.code).toBe("confirmation_required")
        const ran = await callTool("store", tokens.access_token, "call_store_api", {
          ...call,
          confirm_token: String(asked.structuredContent.confirm_token),
        })
        expect(ran.structuredContent.status).toBeGreaterThanOrEqual(400)
        expect(ran.structuredContent.code).toBeUndefined()
      })

      it("limits a buyer to 30 calls a minute", async () => {
        const buyer = await signUpCustomer(api, publishableKey, `buyer-${Date.now()}@example.test`)
        const { tokens } = await signIn(buyer.headers, "store")
        // A window can roll over mid-loop, so allow up to two windows' worth.
        let answered = 0
        let limited: ErrorResponse | undefined
        while (!limited && answered < 61) {
          limited = await rpcRequest("/mcp/store", tokens.access_token, "tools/list", {}).then(
            () => {
              answered += 1
              return undefined
            },
            (error: { response: ErrorResponse }) => error.response
          )
        }
        expect(answered).toBeGreaterThanOrEqual(30)
        expect(limited?.status).toBe(429)
        expect(Number(limited?.headers["retry-after"])).toBeGreaterThan(0)
      })
    })
  },
})
