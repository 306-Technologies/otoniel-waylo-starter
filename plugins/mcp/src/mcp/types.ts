export type Api = "admin" | "store"

export type HttpMethod = "GET" | "POST" | "DELETE"

export type { Operation } from "./operations/schema"

export type QueryValue = string | number | boolean
export type Query = Record<string, QueryValue | QueryValue[]>

export type CallResult = {
  status: number
  body: unknown
  truncated: boolean
}

export type RefusalCode =
  | "writes_disabled"
  | "write_not_allowed"
  | "read_not_allowed"
  | "invalid_path"
  | "no_publishable_key"
  | "mcp_not_allowed"
  | "mcp_read_only"
  | "confirmation_required"
  | "confirmation_invalid"
