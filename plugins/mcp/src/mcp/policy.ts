import type { Api, HttpMethod } from "./types"

const ID = "[^/]+"
const path = (pattern: string) => new RegExp(`^${pattern}(/.*)?$`)
const exact = (pattern: string) => new RegExp(`^${pattern}$`)

// Refused on both endpoints for every actor (ADR 0023): each is a way to gain
// access, or holds tokens. Matched on the lower-cased path, because Express
// routes match regardless of case.
const REFUSED_WRITES = [
  path("/admin/access-control"),
  path("/admin/rbac"),
  path("/admin/views/access-(users|roles)"),
  path("/admin/api-keys"),
  path("/admin/invites"),
  path("/admin/users"),
  path("/admin/mcp"),
  path("/admin/workflows-executions"),
  // An automation can send store data to any URL, and its responses carry
  // webhook signing secrets.
  path("/admin/automations"),
  path("/admin/views/automation[a-z-]*"),
  path("/store/mcp"),
  // A buyer identity token would let the MCP client act as the buyer elsewhere.
  path("/store/buyer-identity"),
]

const REFUSED_READS = [
  path("/admin/invites"),
  path("/admin/api-keys"),
  path("/admin/workflows-executions"),
  path("/admin/automations"),
  path("/admin/notifications"),
  path("/admin/search-indexes"),
  path("/admin/index"),
  path("/admin/mcp/(connections|audit)"),
]

// Buyers: payment sessions and their own email, besides the lists above. The
// auth and password routes live under /auth, which no tool can reach.
const REFUSED_BUYER = [
  path(`/store/payment-collections/${ID}/payment-sessions`),
]

export type Refusal = "read_not_allowed" | "write_not_allowed"

// The path as Express matches it: regardless of case and of a trailing slash.
const normalize = (path: string) => {
  const lower = path.toLowerCase()
  return lower.length > 1 && lower.endsWith("/") ? lower.replace(/\/+$/, "") : lower
}

export function refusedCall(
  api: Api,
  method: HttpMethod,
  rawPath: string,
  body?: Record<string, unknown>
): Refusal | undefined {
  const normalized = normalize(rawPath)
  if (method === "GET") {
    return REFUSED_READS.some((pattern) => pattern.test(normalized))
      ? "read_not_allowed"
      : undefined
  }

  if (REFUSED_WRITES.some((pattern) => pattern.test(normalized))) {
    return "write_not_allowed"
  }
  if (api === "store" && REFUSED_BUYER.some((pattern) => pattern.test(normalized))) {
    return "write_not_allowed"
  }
  if (api === "store" && exact("/store/customers/me").test(normalized) && body && "email" in body) {
    return "write_not_allowed"
  }
  return undefined
}

type Confirmable = { method: HttpMethod; path: RegExp; summary: string }

const ADMIN_CONFIRM: Confirmable[] = [
  { method: "POST", path: exact(`/admin/payments/${ID}/refund`), summary: "Refund a payment" },
  { method: "POST", path: exact(`/admin/payments/${ID}/capture`), summary: "Capture a payment" },
  {
    method: "POST",
    path: exact(`/admin/payment-collections/${ID}/mark-as-paid`),
    summary: "Mark a payment collection as paid",
  },
  { method: "POST", path: exact(`/admin/orders/${ID}/cancel`), summary: "Cancel an order" },
  { method: "POST", path: exact(`/admin/orders/${ID}/credit-lines`), summary: "Add a credit line to an order" },
  { method: "POST", path: path(`/admin/orders/${ID}/transfer`), summary: "Transfer an order to another customer" },
  { method: "POST", path: exact(`/admin/returns/${ID}/receive/confirm`), summary: "Complete a return" },
  { method: "POST", path: exact(`/admin/returns/${ID}/request`), summary: "Confirm a return request" },
  { method: "POST", path: exact(`/admin/claims/${ID}/request`), summary: "Complete a claim" },
  { method: "POST", path: exact(`/admin/exchanges/${ID}/request`), summary: "Complete an exchange" },
  { method: "POST", path: exact(`/admin/order-edits/${ID}/confirm`), summary: "Confirm an order edit" },
  {
    method: "POST",
    path: exact(`/admin/draft-orders/${ID}/convert-to-order`),
    summary: "Convert a draft order into an order",
  },
  { method: "POST", path: path("/admin/price-lists"), summary: "Change a price list" },
  { method: "POST", path: path("/admin/tax-rules"), summary: "Create or change a tax rule" },
  { method: "POST", path: path(`/admin/companies/${ID}/credit`), summary: "Change a company's credit" },
]

const STORE_CONFIRM: Confirmable[] = [
  { method: "POST", path: exact(`/store/carts/${ID}/complete`), summary: "Place the order for a cart" },
  { method: "POST", path: exact(`/store/quotes/${ID}/accept`), summary: "Accept a quote" },
  {
    method: "POST",
    path: exact(`/store/approval-requests/${ID}/decisions`),
    summary: "Approve or reject an approval request",
  },
  {
    method: "POST",
    path: path(`/store/companies/me/employees/${ID}/spending-limits`),
    summary: "Change an employee's spending limit",
  },
  {
    method: "POST",
    path: exact(`/store/companies/me/employees/${ID}`),
    summary: "Change an employee's role or details",
  },
]

// The summary of what a call would do, when it needs a person to confirm it
// first. Every DELETE does.
export function confirmationSummary(
  api: Api,
  method: HttpMethod,
  rawPath: string
): string | undefined {
  if (method === "GET") {
    return undefined
  }
  const normalized = normalize(rawPath)
  if (method === "DELETE") {
    return `Delete ${rawPath}`
  }
  const match = (api === "admin" ? ADMIN_CONFIRM : STORE_CONFIRM).find(
    (entry) => entry.method === method && entry.path.test(normalized)
  )
  return match ? `${match.summary} (${method} ${rawPath})` : undefined
}
