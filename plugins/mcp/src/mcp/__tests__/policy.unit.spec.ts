import { confirmationSummary, refusedCall } from "../policy"

describe("refusedCall", () => {
  it.each([
    ["/admin/access-control/roles"],
    ["/admin/access-control/users/user_1/roles"],
    ["/admin/api-keys"],
    ["/admin/invites"],
    ["/admin/users/user_1"],
    ["/admin/users/user_1/reset-password"],
    ["/admin/mcp/settings"],
    ["/admin/workflows-executions/wf/run"],
    ["/admin/automations"],
    ["/admin/automations/auto_1/actions/act_1/rotate-secret"],
    ["/ADMIN/Api-Keys"],
  ])("refuses writes to %s on both endpoints", (path) => {
    expect(refusedCall("admin", "POST", path)).toBe("write_not_allowed")
    expect(refusedCall("admin", "DELETE", path)).toBe("write_not_allowed")
  })

  it.each([
    ["/admin/invites"],
    ["/admin/api-keys/apk_1"],
    ["/admin/workflows-executions"],
    ["/admin/automations/auto_1/deliveries"],
    ["/admin/notifications"],
    ["/admin/mcp/audit"],
    ["/admin/mcp/connections"],
  ])("refuses reads of %s", (path) => {
    expect(refusedCall("admin", "GET", path)).toBe("read_not_allowed")
  })

  it("lets ordinary staff calls through to the role check", () => {
    expect(refusedCall("admin", "GET", "/admin/orders")).toBeUndefined()
    expect(refusedCall("admin", "POST", "/admin/products/prod_1")).toBeUndefined()
    expect(refusedCall("admin", "GET", "/admin/mcp/settings")).toBeUndefined()
    expect(refusedCall("admin", "GET", "/admin/users/me")).toBeUndefined()
  })

  it("refuses buyers' payment sessions, email changes and MCP connections", () => {
    expect(refusedCall("store", "POST", "/store/payment-collections/pay_1/payment-sessions")).toBe(
      "write_not_allowed"
    )
    expect(refusedCall("store", "POST", "/store/customers/me", { email: "x@example.com" })).toBe(
      "write_not_allowed"
    )
    expect(refusedCall("store", "DELETE", "/store/mcp/connections/mcpgrt_1")).toBe("write_not_allowed")
    expect(refusedCall("store", "POST", "/store/buyer-identity/token")).toBe("write_not_allowed")
    expect(refusedCall("store", "POST", "/store/buyer-identity/token/")).toBe("write_not_allowed")
    expect(refusedCall("store", "POST", "/store/customers/me/", { email: "x@example.com" })).toBe(
      "write_not_allowed"
    )
    expect(refusedCall("store", "POST", "/store/customers/me", { first_name: "Ann" })).toBeUndefined()
    expect(refusedCall("store", "POST", "/store/quotes/q_1/accept")).toBeUndefined()
  })
})

describe("confirmationSummary", () => {
  it.each([
    ["admin", "POST", "/admin/payments/pay_1/refund"],
    ["admin", "POST", "/admin/payments/pay_1/capture"],
    ["admin", "POST", "/admin/orders/order_1/cancel"],
    ["admin", "POST", "/admin/returns/ret_1/receive/confirm"],
    ["admin", "POST", "/admin/claims/claim_1/request"],
    ["admin", "POST", "/admin/order-edits/oe_1/confirm"],
    ["admin", "POST", "/admin/draft-orders/do_1/convert-to-order"],
    ["admin", "POST", "/admin/price-lists/pl_1/prices/batch"],
    ["admin", "POST", "/admin/tax-rules"],
    ["admin", "POST", "/admin/tax-rules/taxrule_1"],
    ["admin", "DELETE", "/admin/products/prod_1"],
    ["store", "POST", "/store/carts/cart_1/complete"],
    ["store", "POST", "/store/quotes/q_1/accept"],
    ["store", "POST", "/store/approval-requests/apr_1/decisions"],
    ["store", "POST", "/store/companies/me/employees/emp_1/spending-limits"],
    ["store", "POST", "/store/companies/me/employees/emp_1"],
    ["admin", "POST", "/admin/orders/order_1/credit-lines"],
    ["admin", "POST", "/admin/orders/order_1/transfer"],
    ["store", "DELETE", "/store/companies/me/employees/emp_1"],
  ] as const)("asks before %s %s %s", (api, method, path) => {
    expect(confirmationSummary(api, method, path)).toEqual(expect.any(String))
  })

  it.each([
    ["admin", "POST", "/admin/payments/pay_1/refund/"],
    ["admin", "POST", "/ADMIN/Orders/order_1/Cancel//"],
    ["admin", "POST", "/admin/payment-collections/paycol_1/mark-as-paid"],
    ["store", "POST", "/store/quotes/q_1/accept/"],
    ["store", "POST", "/store/carts/cart_1/complete/"],
  ] as const)("can't be skipped with a trailing slash or case: %s %s %s", (api, method, path) => {
    expect(confirmationSummary(api, method, path)).toEqual(expect.any(String))
  })

  it("lets reads and ordinary writes run straight away", () => {
    expect(confirmationSummary("admin", "GET", "/admin/payments/pay_1/refund")).toBeUndefined()
    expect(confirmationSummary("admin", "POST", "/admin/products/prod_1")).toBeUndefined()
    expect(confirmationSummary("store", "POST", "/store/quotes/q_1/messages")).toBeUndefined()
  })
})
