import path from "node:path"

import { tenantFrom, type ModuleRegistration, type RuntimeEnv } from "./runtime"

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"])

// Printable ASCII with no spaces. Anything else makes fetch throw an error whose message
// contains the header, key included.
const API_KEY_PATTERN = /^[\x21-\x7e]+$/

function typesenseUrl(env: RuntimeEnv, raw: string): string {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error("TYPESENSE_URL is not a valid URL")
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("TYPESENSE_URL must be an http(s) URL")
  }
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("TYPESENSE_URL must be the Typesense origin, with no path, credentials or query")
  }
  if (url.protocol === "http:") {
    const allowed = LOOPBACK_HOSTS.has(url.hostname) || env.TYPESENSE_ALLOW_HTTP === "true"
    if (!allowed || env.NODE_ENV === "production") {
      throw new Error(
        "TYPESENSE_URL must use https, except for localhost or with TYPESENSE_ALLOW_HTTP=true outside production",
      )
    }
  }
  return url.origin
}

// With TYPESENSE_URL unset, Medusa's default Postgres search provider stays in place. Otherwise
// Typesense becomes the default provider and every collection carries the tenant's prefix, so
// tenants sharing a cluster never share a collection. Postgres stays registered so a switch can
// drop the indexes it held.
export function searchModules(env: RuntimeEnv): ModuleRegistration[] {
  const raw = env.TYPESENSE_URL?.trim()
  if (!raw) return []
  const apiKey = env.TYPESENSE_API_KEY?.trim()
  if (!apiKey) throw new Error("TYPESENSE_URL is set but TYPESENSE_API_KEY is not")
  if (!API_KEY_PATTERN.test(apiKey)) {
    throw new Error("TYPESENSE_API_KEY must be printable ASCII with no spaces or line breaks")
  }
  const url = typesenseUrl(env, raw)
  // The module joins the prefix and the index name with "_". A tenant with "_" would let
  // "acme" own every "acme_eu" collection, so the tenant must not contain one.
  const tenant = tenantFrom(env)
  if (tenant.includes("_")) {
    throw new Error("TENANT_ID may not contain _ when TYPESENSE_URL is set")
  }
  const prefix = `waylo_commerce_${tenant}`
  const plugin = path.dirname(require.resolve("@waylo-commerce/search/package.json"))

  return [
    {
      resolve: "@medusajs/medusa/search",
      options: {
        default_provider: "typesense",
        index_prefix: prefix,
        providers: [
          {
            resolve: "@medusajs/medusa/search-postgres",
            id: "postgres",
            options: { engine: "native" },
          },
          {
            resolve: path.join(plugin, ".medusa/server/src/providers/typesense"),
            id: "typesense",
            options: { url, api_key: apiKey, collection_prefix: `${prefix}_` },
          },
        ],
      },
    },
  ]
}
