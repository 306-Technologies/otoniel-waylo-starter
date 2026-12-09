import {
  buildUrl,
  isAllowedWrite,
  isBlockedRead,
  isDraftProduct,
  isValidPath,
  isWrite,
  MAX_BODY_CHARS,
  needsDraftProduct,
  resolveBaseUrl,
  toCallResult,
} from "../call-api"

describe("isValidPath", () => {
  it.each([
    ["admin", "/admin/companies", true],
    ["admin", "/admin/products/prod_123/variants", true],
    ["store", "/store/products", true],
    ["admin", "/store/products", false],
    ["store", "/admin/companies", false],
    ["admin", "/admin/../store/carts", false],
    ["admin", "/admin/./users", false],
    ["admin", "/admin//users", false],
    ["admin", "/admin/companies?limit=1", false],
    ["admin", "http://evil.example/admin/x", false],
    ["admin", "/auth/user/emailpass", false],
    ["admin", "/ADMIN/users", false],
    ["admin", "/admin\\..\\auth", false],
    ["admin", "/admin/%2e%2e/auth", false],
    ["admin", "/admin/%70romotions", false],
    ["admin", "/admin/promotions;x", false],
    ["admin", "/admin/@evil.example", false],
    ["admin", "/admin/x:y", false],
    ["admin", "/admin/companies#x", false],
    ["store", "/store/../admin/users", false],
  ] as const)("%s %s → %s", (api, path, expected) => {
    expect(isValidPath(api, path)).toBe(expected)
  })
})

describe("isWrite", () => {
  it("treats everything but GET as a write", () => {
    expect(isWrite("GET")).toBe(false)
    expect(isWrite("POST")).toBe(true)
    expect(isWrite("DELETE")).toBe(true)
  })
})

describe("buildUrl", () => {
  it("keeps the base host and repeats array values", () => {
    const url = buildUrl("http://127.0.0.1:9000", "/admin/companies", {
      limit: 5,
      status: ["active", "pending"],
    })

    expect(url.toString()).toBe(
      "http://127.0.0.1:9000/admin/companies?limit=5&status=active&status=pending"
    )
  })
})

describe("toCallResult", () => {
  it("parses JSON bodies", () => {
    expect(toCallResult(200, '{"a":1}')).toEqual({ status: 200, body: { a: 1 }, truncated: false })
  })

  it("keeps non-JSON bodies as text", () => {
    expect(toCallResult(502, "Bad gateway")).toEqual({
      status: 502,
      body: "Bad gateway",
      truncated: false,
    })
  })

  it("cuts long bodies", () => {
    const result = toCallResult(200, "x".repeat(MAX_BODY_CHARS + 1))

    expect(result.truncated).toBe(true)
    expect(typeof result.body === "string" && result.body.length).toBe(MAX_BODY_CHARS)
  })
})

describe("isAllowedWrite", () => {
  it.each([
    ["POST", "/admin/companies", undefined, true],
    ["POST", "/admin/Companies/comp_1", undefined, true],
    ["POST", "/admin/companies/comp_1/addresses/caddr_1", undefined, true],
    ["DELETE", "/admin/companies/comp_1/addresses/caddr_1", undefined, true],
    ["POST", "/admin/customers/cus_1", undefined, true],
    ["POST", "/admin/products", { title: "Towel", options: [] }, true],
    ["POST", "/admin/companies", { name: "N", email: "b@n.example" }, true],
    ["POST", "/admin/customers", { email: "jo@n.example", first_name: "Jo" }, true],
    ["POST", "/admin/customers/cus_1", { email: "other@n.example" }, false],
    ["POST", "/admin/products/prod_1", { is_giftcard: true }, false],
    ["POST", "/admin/products/prod_1", { discountable: true }, false],
    ["POST", "/admin/products/prod_1", { shipping_profile_id: "sp_1" }, false],
    ["POST", "/admin/products/prod_1", { sales_channels: [] }, false],
    ["POST", "/admin/products/prod_1", { status: "published" }, false],
    ["POST", "/admin/products/prod_1", { options: [] }, false],
    ["POST", "/admin/products/prod_1", { categories: [], type_id: "ptyp_1" }, true],
    ["POST", "/admin/product-categories", { is_internal: false }, false],
    ["POST", "/admin/product-categories", { name: "Rags" }, true],
    ["POST", "/admin/product-categories/pcat_1", { name: "Renamed" }, false],
    ["POST", "/admin/collections/pcol_1", { title: "Renamed" }, false],
    ["POST", "/admin/collections", { title: "New" }, false],
    ["POST", "/admin/product-tags/ptag_1", { value: "x" }, false],
    ["POST", "/admin/companies", { name: "N", settings_override: {} }, false],
    ["POST", "/admin/companies/comp_1", { settings_override: null }, false],
    ["POST", "/admin/companies/comp_1", { status: "active" }, false],
    ["POST", "/admin/search-indexes/idx_1/reindex", undefined, false],
    ["POST", "/admin/orders/order_1", { email: "x@y.example" }, false],
    ["POST", "/admin/products/prod_1", { variants: [] }, false],
    ["POST", "/admin/companies/comp_1/employees", undefined, false],
    ["POST", "/admin/companies/comp_1/employees/emp_1", undefined, false],
    ["DELETE", "/admin/companies/comp_1", undefined, false],
    ["DELETE", "/admin/products/prod_1", undefined, false],
    ["POST", "/admin/products/batch", undefined, false],
    ["POST", "/admin/products/import", undefined, false],
    ["POST", "/admin/products/prod_1/variants/var_1", undefined, false],
    ["POST", "/admin/orders/order_1/payment-sessions/authorize", undefined, false],
    ["POST", "/admin/payments/pay_1/refund", undefined, false],
    ["POST", "/admin/customer-groups/cusgroup_1/customers", undefined, false],
    ["POST", "/admin/customers/cus_1/customer-groups", undefined, false],
    ["POST", "/admin/regions/reg_1", undefined, false],
    ["POST", "/admin/promotions", undefined, false],
    ["POST", "/admin/b2b-settings", undefined, false],
    ["POST", "/admin/mcp/settings", undefined, false],
    ["POST", "/admin/some-future-route", undefined, false],
  ] as const)("%s %s %j → %s", (method, path, body, expected) => {
    expect(isAllowedWrite(method, path, body)).toBe(expected)
  })
})

describe("isBlockedRead", () => {
  it.each([
    ["/admin/invites", true],
    ["/admin/Invites/inv_1", true],
    ["/admin/notifications", true],
    ["/admin/api-keys", true],
    ["/admin/automations/auto_1/deliveries", true],
    ["/admin/payments", false],
    ["/admin/products", false],
    ["/admin/companies", false],
  ] as const)("%s → %s", (path, expected) => {
    expect(isBlockedRead(path)).toBe(expected)
  })
})

describe("resolveBaseUrl", () => {
  it("defaults to this server on loopback", () => {
    expect(resolveBaseUrl(undefined, 9123)).toBe("http://127.0.0.1:9123")
  })

  it("accepts https and loopback http", () => {
    expect(resolveBaseUrl("https://api.example/x", 1)).toBe("https://api.example")
    expect(resolveBaseUrl("http://localhost:9000", 1)).toBe("http://localhost:9000")
  })

  it("refuses plain http to another host, which would send the key in the clear", () => {
    expect(() => resolveBaseUrl("http://api.internal:9000", 1)).toThrow("MCP_BACKEND_URL")
  })
})

describe("draft-only product updates", () => {
  it("applies to product updates only", () => {
    expect(needsDraftProduct("POST", "/admin/Products/prod_1")).toBe(true)
    expect(needsDraftProduct("POST", "/admin/products")).toBe(false)
    expect(needsDraftProduct("POST", "/admin/companies/comp_1")).toBe(false)
  })

  it("passes only a product the route reports as a draft", () => {
    expect(isDraftProduct({ status: 200, body: { product: { status: "draft", variants: [] } }, truncated: false })).toBe(true)
    expect(
      isDraftProduct({ status: 200, body: { product: { status: "draft", variants: [{ id: "variant_1" }] } }, truncated: false })
    ).toBe(false)
    expect(isDraftProduct({ status: 200, body: { product: { status: "draft" } }, truncated: false })).toBe(false)
    expect(isDraftProduct({ status: 200, body: { product: { status: "published", variants: [] } }, truncated: false })).toBe(false)
    expect(isDraftProduct({ status: 404, body: { message: "Not found" }, truncated: false })).toBe(false)
    expect(isDraftProduct({ status: 200, body: "oops", truncated: false })).toBe(false)
  })
})
