import {
  authorizationServerMetadata,
  endpointForResource,
  isAllowedRedirectUri,
  protectedResourceMetadata,
  publicBaseUrl,
} from "../oauth"
import { rateWindow } from "../rate-limit"

describe("oauth", () => {
  it("allows https and loopback http redirect URIs only", () => {
    expect(isAllowedRedirectUri("https://claude.ai/api/mcp/auth_callback")).toBe(true)
    expect(isAllowedRedirectUri("http://localhost:33418/callback")).toBe(true)
    expect(isAllowedRedirectUri("http://127.0.0.1:5000/cb")).toBe(true)
    expect(isAllowedRedirectUri("http://[::1]:5000/cb")).toBe(true)
    expect(isAllowedRedirectUri("http://example.com/cb")).toBe(false)
    expect(isAllowedRedirectUri("javascript:alert(1)")).toBe(false)
    expect(isAllowedRedirectUri("https://example.com/cb#frag")).toBe(false)
    expect(isAllowedRedirectUri("https://user:pass@example.com/cb")).toBe(false)
    expect(isAllowedRedirectUri("not a url")).toBe(false)
  })

  it("maps a resource to its endpoint by path", () => {
    expect(endpointForResource("https://shop.example.com/mcp/admin")).toBe("admin")
    expect(endpointForResource("https://shop.example.com/mcp/store/")).toBe("store")
    expect(endpointForResource("https://shop.example.com/mcp")).toBeUndefined()
    expect(endpointForResource("https://shop.example.com/mcp/admin?x=1")).toBeUndefined()
    expect(endpointForResource("https://shop.example.com/mcp/admin/extra")).toBeUndefined()
    expect(endpointForResource("mcp/admin")).toBeUndefined()
  })

  it("describes the authorization server and each resource", () => {
    const base = "https://shop.example.com"
    expect(authorizationServerMetadata(base)).toMatchObject({
      issuer: base,
      token_endpoint: `${base}/oauth/token`,
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none"],
    })
    expect(protectedResourceMetadata(base, "store")).toMatchObject({
      resource: `${base}/mcp/store`,
      authorization_servers: [base],
    })
  })

  it("prefers MCP_PUBLIC_URL over the request", () => {
    expect(publicBaseUrl("https://shop.example.com/some/path", { protocol: "http", host: "internal:9000" })).toBe(
      "https://shop.example.com"
    )
    expect(publicBaseUrl(undefined, { protocol: "http", host: "localhost:9000" })).toBe("http://localhost:9000")
  })

  it("counts calls in one-minute windows", () => {
    const window = rateWindow(Date.UTC(2026, 10, 26, 10, 0, 45))
    expect(window.start.toISOString()).toBe("2026-11-26T10:00:00.000Z")
    expect(window.retryAfterSeconds).toBe(15)
  })
})
