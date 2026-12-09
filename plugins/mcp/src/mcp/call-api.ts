import { MedusaError } from "@medusajs/framework/utils"
import type { Api, CallResult, HttpMethod, Query } from "./types"

export const MAX_BODY_CHARS = 100_000
export const CALL_TIMEOUT_MS = 30_000

// No %, \\ or ; is allowed: the allow and block lists compare the path as sent,
// so an encoded segment must never reach them.
const PATH_PATTERN = /^\/(admin|store)\/[A-Za-z0-9_\-./]*$/

type AllowedWrite = {
  method: HttpMethod
  path: RegExp
  fields: string[]
}

const ID = "[^/]+"
const route = (pattern: string) => new RegExp(`^/admin/${pattern}$`)

const COMPANY = ["name", "email", "phone", "tax_id", "currency_code", "metadata"]
const ADDRESS = [
  "first_name",
  "last_name",
  "company",
  "address_1",
  "address_2",
  "city",
  "province",
  "postal_code",
  "country_code",
  "phone",
  "metadata",
]
const COMPANY_ADDRESS = [...ADDRESS, "type", "is_default"]
const CUSTOMER_ADDRESS = [...ADDRESS, "address_name", "is_default_shipping", "is_default_billing"]
const CUSTOMER = ["first_name", "last_name", "company_name", "phone", "metadata"]
// No status (new products stay drafts), variants or prices, is_giftcard
// (skips tax), discountable, shipping profile or sales channels. Updates
// reach drafts only (DRAFT_ONLY), because groupings pick tax rates and
// promotion targets.
const PRODUCT_CREATE = [
  "title",
  "subtitle",
  "description",
  "handle",
  "images",
  "thumbnail",
  "type_id",
  "collection_id",
  "categories",
  "tags",
  "options",
  "weight",
  "length",
  "height",
  "width",
  "hs_code",
  "mid_code",
  "origin_country",
  "material",
  "external_id",
  "metadata",
]
const PRODUCT_UPDATE = PRODUCT_CREATE.filter((field) => field !== "options")
const CATEGORY = ["name", "description", "handle", "parent_category_id", "rank", "metadata"]
const TAG_OR_TYPE = ["value", "metadata"]

// The only writes the MCP tools make, and the only body fields they may
// send (ADR 0020). Anything else is refused.
const ALLOWED_WRITES: AllowedWrite[] = [
  { method: "POST", path: route("companies"), fields: COMPANY },
  { method: "POST", path: route(`companies/${ID}`), fields: COMPANY },
  { method: "POST", path: route(`companies/${ID}/addresses`), fields: COMPANY_ADDRESS },
  { method: "POST", path: route(`companies/${ID}/addresses/${ID}`), fields: COMPANY_ADDRESS },
  { method: "DELETE", path: route(`companies/${ID}/addresses/${ID}`), fields: [] },
  { method: "POST", path: route("customers"), fields: [...CUSTOMER, "email"] },
  { method: "POST", path: route(`customers/${ID}`), fields: CUSTOMER },
  { method: "POST", path: route(`customers/${ID}/addresses`), fields: CUSTOMER_ADDRESS },
  { method: "POST", path: route(`customers/${ID}/addresses/${ID}`), fields: CUSTOMER_ADDRESS },
  { method: "DELETE", path: route(`customers/${ID}/addresses/${ID}`), fields: [] },
  { method: "POST", path: route("products"), fields: PRODUCT_CREATE },
  { method: "POST", path: route(`products/${ID}`), fields: PRODUCT_UPDATE },
  { method: "POST", path: route("product-categories"), fields: CATEGORY },
  { method: "POST", path: route("(product-tags|product-types)"), fields: TAG_OR_TYPE },
]

// Reads the MCP tools never make: the areas staff need a view permission for
// because they hold tokens, secrets or delivery payloads.
const BLOCKED_READS = [
  /^\/admin\/(invites|api-keys|workflows-executions|automations|notifications|search-indexes|index)(\/|$)/,
]

const RESERVED_SEGMENTS = new Set(["batch", "import", "imports", "export", "exports"])

// Express matches routes regardless of case, so paths are compared lower-cased.
export function isAllowedWrite(
  method: HttpMethod,
  path: string,
  body?: Record<string, unknown>
): boolean {
  const normalized = path.toLowerCase()
  if (normalized.split("/").some((segment) => RESERVED_SEGMENTS.has(segment))) {
    return false
  }

  const allowed = ALLOWED_WRITES.find(
    (entry) => entry.method === method && entry.path.test(normalized)
  )
  return Boolean(
    allowed && Object.keys(body ?? {}).every((field) => allowed.fields.includes(field))
  )
}

const DRAFT_ONLY = route(`products/${ID}`)

export function needsDraftProduct(method: HttpMethod, path: string): boolean {
  return method === "POST" && DRAFT_ONLY.test(path.toLowerCase())
}

// A draft with no variants can't be in a cart, an order or a quote, so
// changing it can't change what anyone pays.
export function isDraftProduct(result: CallResult): boolean {
  const body = result.body
  if (result.status !== 200 || typeof body !== "object" || body === null || !("product" in body)) {
    return false
  }

  const product = body.product
  return (
    typeof product === "object" &&
    product !== null &&
    "status" in product &&
    product.status === "draft" &&
    "variants" in product &&
    Array.isArray(product.variants) &&
    product.variants.length === 0
  )
}

export function isBlockedRead(path: string): boolean {
  const normalized = path.toLowerCase()
  return BLOCKED_READS.some((pattern) => pattern.test(normalized))
}

export function isValidPath(api: Api, path: string): boolean {
  const match = PATH_PATTERN.exec(path)
  return (
    match?.[1] === api &&
    !path.split("/").some((segment) => segment === "." || segment === "..") &&
    !path.includes("//")
  )
}

export function isWrite(method: HttpMethod): boolean {
  return method !== "GET"
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"])

// The caller's secret key goes to this URL, so it must stay on this machine
// or use TLS.
export function resolveBaseUrl(configured: string | undefined, localPort: number | undefined): string {
  if (!configured) {
    return `http://127.0.0.1:${localPort ?? 9000}`
  }

  const url = new URL(configured)
  if (url.protocol !== "https:" && !(url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname))) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "MCP_BACKEND_URL must use https, or http on localhost"
    )
  }

  return url.origin
}

export function buildUrl(baseUrl: string, path: string, query?: Query): URL {
  const url = new URL(path, baseUrl)
  for (const [key, value] of Object.entries(query ?? {})) {
    for (const item of Array.isArray(value) ? value : [value]) {
      url.searchParams.append(key, String(item))
    }
  }
  return url
}

export function toCallResult(status: number, text: string): CallResult {
  if (text.length > MAX_BODY_CHARS) {
    return { status, body: text.slice(0, MAX_BODY_CHARS), truncated: true }
  }

  try {
    return { status, body: text ? JSON.parse(text) : null, truncated: false }
  } catch {
    return { status, body: text, truncated: false }
  }
}

async function readCapped(response: Response): Promise<string> {
  if (!response.body) {
    return ""
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let text = ""
  while (text.length <= MAX_BODY_CHARS) {
    const { done, value } = await reader.read()
    if (done) {
      return text + decoder.decode()
    }
    text += decoder.decode(value, { stream: true })
  }

  await reader.cancel()
  return text
}

export async function callApi(input: {
  url: URL
  method: HttpMethod
  headers: Record<string, string>
  body?: Record<string, unknown>
}): Promise<CallResult> {
  const response = await fetch(input.url, {
    method: input.method,
    headers: {
      accept: "application/json",
      ...(input.body ? { "content-type": "application/json" } : {}),
      ...input.headers,
    },
    body: input.body ? JSON.stringify(input.body) : undefined,
    redirect: "manual",
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
  })

  return toCallResult(response.status, await readCapped(response))
}
