import { MedusaError } from "@medusajs/framework/utils"

import type {
  TypesenseCollection,
  TypesenseCollectionSchema,
  TypesenseImportLine,
  TypesenseSearchParams,
} from "./types"

const TIMEOUT_MS = 10_000
const MAX_ERROR_LENGTH = 500

export type TypesenseConfig = { url: URL; apiKey: string }

export type Fetch = (url: URL, init: RequestInit) => Promise<Response>

const errorType = (status: number | null) => {
  if (status === 404) return MedusaError.Types.NOT_FOUND
  if (status !== null && status >= 400 && status < 500 && status !== 408 && status !== 429) {
    return MedusaError.Types.INVALID_DATA
  }
  return MedusaError.Types.UNEXPECTED_STATE
}

// `status` is what the Search module's seeding reads to back off on a rate limit (429).
export class TypesenseError extends MedusaError {
  constructor(
    message: string,
    readonly status: number | null = null,
  ) {
    super(errorType(status), message.slice(0, MAX_ERROR_LENGTH))
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const failureCode = (error: unknown): string => {
  if (!(error instanceof Error)) return "unknown"
  const cause: unknown = "cause" in error ? error.cause : undefined
  const code = isRecord(cause) && "code" in cause ? String(cause.code) : ""
  return [error.name, code].filter(Boolean).join(" ").slice(0, 80)
}

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export function createTypesenseClient(
  config: TypesenseConfig,
  fetchImpl: Fetch = fetch,
) {
  const request = async (
    method: "GET" | "POST" | "DELETE",
    path: string,
    action: string,
    options: { params?: Record<string, string>; json?: unknown; jsonl?: string } = {},
  ): Promise<{ status: number; text: string }> => {
    const url = new URL(path, config.url)
    url.search = new URLSearchParams(options.params ?? {}).toString()
    const body =
      options.jsonl ?? (options.json === undefined ? undefined : JSON.stringify(options.json))
    let response: Response
    try {
      response = await fetchImpl(url, {
        method,
        headers: {
          "X-TYPESENSE-API-KEY": config.apiKey,
          ...(body === undefined
            ? {}
            : { "Content-Type": options.jsonl === undefined ? "application/json" : "text/plain" }),
        },
        body,
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch (error) {
      // Never copy fetch's message: for a bad header it contains the API key.
      throw new TypesenseError(`${action} failed (${failureCode(error)})`)
    }
    const text = await response.text().catch(() => "")
    return { status: response.status, text }
  }

  const fail = (action: string, status: number, text: string): never => {
    const json = parseJson(text)
    const detail = isRecord(json) && typeof json.message === "string" ? json.message : ""
    throw new TypesenseError(
      `${action} answered ${status}${detail ? `: ${detail}` : ""}`,
      status,
    )
  }

  const expectJson = async (
    method: "GET" | "POST" | "DELETE",
    path: string,
    action: string,
    options: { params?: Record<string, string>; json?: unknown } = {},
  ): Promise<unknown> => {
    const { status, text } = await request(method, path, action, options)
    if (status < 200 || status >= 300) fail(action, status, text)
    return parseJson(text)
  }

  const collectionPath = (name: string) => `/collections/${encodeURIComponent(name)}`

  return {
    async listCollections(): Promise<TypesenseCollection[]> {
      const json = await expectJson("GET", "/collections", "Listing collections")
      if (!Array.isArray(json)) {
        throw new TypesenseError("Listing collections answered without a list")
      }
      return json.filter(isRecord).flatMap((collection) =>
        typeof collection.name === "string"
          ? [
              {
                name: collection.name,
                num_documents:
                  typeof collection.num_documents === "number" ? collection.num_documents : 0,
                created_at:
                  typeof collection.created_at === "number" ? collection.created_at : undefined,
              },
            ]
          : [],
      )
    },

    async createCollection(schema: TypesenseCollectionSchema): Promise<void> {
      await expectJson("POST", "/collections", `Creating collection ${schema.name}`, {
        json: schema,
      })
    },

    // A collection that is already gone counts as deleted.
    async deleteCollection(name: string): Promise<void> {
      const action = `Deleting collection ${name}`
      const { status, text } = await request("DELETE", collectionPath(name), action)
      if (status === 404) return
      if (status < 200 || status >= 300) fail(action, status, text)
    },

    // Answers one line per document, in order. Typesense returns 200 even when some lines
    // failed, so the caller checks each one.
    async importDocuments(
      name: string,
      documents: Record<string, unknown>[],
    ): Promise<TypesenseImportLine[]> {
      const action = `Importing into ${name}`
      const { status, text } = await request(
        "POST",
        `${collectionPath(name)}/documents/import`,
        action,
        {
          params: { action: "upsert" },
          jsonl: documents.map((document) => JSON.stringify(document)).join("\n"),
        },
      )
      if (status !== 200) fail(action, status, text)
      return text
        .split("\n")
        .filter((line) => line.trim() !== "")
        .map((line) => {
          const json = parseJson(line)
          if (!isRecord(json)) return { success: false, error: "Unreadable import result" }
          return {
            success: json.success === true,
            error: typeof json.error === "string" ? json.error : undefined,
          }
        })
    },

    async deleteDocuments(name: string, filterBy: string): Promise<void> {
      await expectJson(
        "DELETE",
        `${collectionPath(name)}/documents`,
        `Deleting documents from ${name}`,
        { params: { filter_by: filterBy } },
      )
    },

    async truncate(name: string): Promise<void> {
      await expectJson("DELETE", `${collectionPath(name)}/documents`, `Emptying ${name}`, {
        params: { truncate: "true" },
      })
    },

    // One request for every query. A query Typesense refuses comes back as an error in its
    // own slot, not as a failed request.
    async multiSearch(searches: TypesenseSearchParams[]): Promise<Record<string, unknown>[]> {
      const json = await expectJson("POST", "/multi_search", "Searching", {
        json: { searches },
      })
      if (!isRecord(json) || !Array.isArray(json.results)) {
        throw new TypesenseError("Searching answered without results")
      }
      if (json.results.length !== searches.length) {
        throw new TypesenseError("Searching answered a different number of results")
      }
      return json.results.map((result) => {
        if (!isRecord(result)) throw new TypesenseError("Searching answered an unreadable result")
        if (typeof result.error === "string") {
          const code = typeof result.code === "number" ? result.code : 400
          throw new TypesenseError(`Searching answered ${code}: ${result.error}`, code)
        }
        return result
      })
    },
  }
}

export type TypesenseClient = ReturnType<typeof createTypesenseClient>
