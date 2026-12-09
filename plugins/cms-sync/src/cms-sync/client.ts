import type { CmsSyncConfig } from "./config"
import type { CatalogCollection } from "./entities/types"

// The CMS side of docs/specs/content/catalog.md, "Writing": upsert by medusaId with the sync
// key, one locale per request.

const TIMEOUT_MS = 10_000
const MAX_ERROR_LENGTH = 500
const LOOKUP_LIMIT = 100
// How many CMS documents a full sync's sweep reads per request.
export const SWEEP_PAGE_SIZE = 200

export type CmsDocument = Record<string, unknown>

export class CmsError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    readonly status: number | null = null,
  ) {
    super(message.slice(0, MAX_ERROR_LENGTH))
    this.name = "CmsError"
  }
}

export type Fetch = (url: URL, init: RequestInit) => Promise<Response>

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

// Payload's errors, as `{ errors: [{ message, isPublic? }] }`.
const errorsOf = (json: unknown): { message: string; isPublic: boolean }[] => {
  if (!isRecord(json) || !Array.isArray(json.errors)) return []
  return json.errors.filter(isRecord).map((error) => ({
    message: typeof error.message === "string" ? error.message : "",
    isPublic: error.isPublic !== false,
  }))
}

// 5xx, 408, 423, 429 and network failures are worth retrying. Payload answers a bulk update with
// 400 whenever one document fails, including for a transient failure it hides ("Something went
// wrong.", `isPublic: false`) or a document lock, so those are retried too. Any other 4xx is a
// request the CMS will keep refusing.
const isRetryable = (status: number, json: unknown) =>
  status >= 500 ||
  status === 408 ||
  status === 423 ||
  status === 429 ||
  (status === 400 &&
    errorsOf(json).some(
      (error) => !error.isPublic || /locked/i.test(error.message),
    ))

// For example "TimeoutError" or "TypeError ECONNREFUSED".
const failureCode = (error: unknown): string => {
  if (!(error instanceof Error)) return "unknown"
  const cause: unknown = "cause" in error ? error.cause : undefined
  const code = isRecord(cause) && "code" in cause ? String(cause.code) : ""
  return [error.name, code].filter(Boolean).join(" ").slice(0, 80)
}

export function createCmsClient(
  config: CmsSyncConfig,
  fetchImpl: Fetch = fetch,
) {
  const request = async (
    method: "GET" | "POST" | "PATCH",
    collection: CatalogCollection,
    params: Record<string, string>,
    body?: CmsDocument,
  ): Promise<{ status: number; json: unknown }> => {
    const url = new URL(`/api/${collection}`, config.url)
    url.search = new URLSearchParams(params).toString()
    let response: Response
    try {
      response = await fetchImpl(url, {
        method,
        headers: {
          Authorization: `users API-Key ${config.apiKey}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch (error) {
      // Never copy fetch's message: for a bad header or URL it contains the Authorization
      // header or the URL itself. The error name and the network code are enough to act on.
      throw new CmsError(`CMS request failed (${failureCode(error)})`, true)
    }
    const json: unknown = await response.json().catch(() => null)
    return { status: response.status, json }
  }

  const fail = (action: string, status: number, json: unknown): never => {
    const detail = errorsOf(json)
      .map((error) => error.message)
      .filter(Boolean)
      .join("; ")
    throw new CmsError(
      `${action} answered ${status}${detail ? `: ${detail}` : ""}`,
      isRetryable(status, json),
      status,
    )
  }

  // Payload caps `limit` at the collection's `maxLimit`. A page shorter than asked for with more
  // to come would silently drop ids, so it is refused.
  const hasNextPage = (json: unknown) =>
    isRecord(json) && json.hasNextPage === true

  // A 200 without `docs` isn't Payload (a proxy page, or the wrong CMS_SYNC_URL). Treating it
  // as "nothing matched" would create duplicates or report an archive that never happened.
  const docsOf = (action: string, json: unknown): CmsDocument[] => {
    if (!isRecord(json) || !Array.isArray(json.docs)) {
      throw new CmsError(`${action} answered without documents`, false, 200)
    }
    return json.docs.filter(isRecord)
  }

  const updateWhere = async (
    collection: CatalogCollection,
    medusaId: string,
    body: CmsDocument,
    locale: string,
  ) => {
    const action = `Updating ${collection} ${medusaId}`
    // An empty id would turn this into an update of every document in the collection.
    if (!medusaId) {
      throw new CmsError(`Updating ${collection} needs a medusaId`, false)
    }
    const { status, json } = await request(
      "PATCH",
      collection,
      {
        "where[medusaId][equals]": medusaId,
        locale,
        depth: "0",
        "select[id]": "true",
        // A sync write only changes Medusa-owned fields, which an editor's save never writes,
        // so it goes through while an editor has the document open.
        overrideLock: "true",
      },
      body,
    )
    if (status !== 200) fail(action, status, json)
    const docs = docsOf(action, json)
    // medusaId is unique in the CMS, so more than one match means the filter didn't apply.
    if (docs.length > 1) {
      throw new CmsError(`${action} matched ${docs.length} documents`, false)
    }
    return docs
  }

  return {
    // Update first, create when nothing matched. A create refused because another sync created
    // the document first is retried as an update.
    async upsert(
      collection: CatalogCollection,
      medusaId: string,
      body: CmsDocument,
      locale = "en",
    ) {
      if ((await updateWhere(collection, medusaId, body, locale)).length) return
      const created = await request(
        "POST",
        collection,
        { locale, depth: "0", "select[id]": "true" },
        { ...body, medusaId },
      )
      if (created.status === 201) return
      if (
        created.status === 400 &&
        (await updateWhere(collection, medusaId, body, locale)).length
      )
        return
      fail(`Creating ${collection} ${medusaId}`, created.status, created.json)
    },

    // An archive for a record the CMS never had changes nothing: there is nothing to keep.
    async archive(
      collection: CatalogCollection,
      medusaId: string,
      body: CmsDocument,
    ) {
      await updateWhere(collection, medusaId, body, "en")
    },

    // Payload ids for Medusa ids, for relationship fields. Ids the CMS doesn't have yet are
    // left out of the map.
    async payloadIds(
      collection: CatalogCollection,
      medusaIds: string[],
    ): Promise<Map<string, number>> {
      const ids = new Map<string, number>()
      const wanted = [...new Set(medusaIds.filter(Boolean))]
      for (let start = 0; start < wanted.length; start += LOOKUP_LIMIT) {
        const chunk = wanted.slice(start, start + LOOKUP_LIMIT)
        const action = `Reading ${collection}`
        const { status, json } = await request("GET", collection, {
          "where[medusaId][in]": chunk.join(","),
          depth: "0",
          limit: String(LOOKUP_LIMIT),
          "select[medusaId]": "true",
        })
        if (status !== 200) fail(action, status, json)
        if (hasNextPage(json)) {
          throw new CmsError(
            `${action} returned fewer than ${LOOKUP_LIMIT} documents per page; raise the collection's maxLimit`,
            false,
          )
        }
        for (const doc of docsOf(action, json)) {
          if (typeof doc.medusaId !== "string") continue
          // Catalog collections use Payload's default numeric ids. Anything else would write
          // broken links, so it stops here.
          if (typeof doc.id !== "number") {
            throw new CmsError(`${action} returned a non-numeric id`, false)
          }
          ids.set(doc.medusaId, doc.id)
        }
      }
      return ids
    },

    // One page of medusaIds of documents that aren't archived and were last written before
    // `before`, for a full sync's sweep. Pages follow Payload ids, not page numbers, because the
    // sweep archives documents as it goes and numbered pages would shift. The end is Payload's
    // `hasNextPage`, not a short page, which a lower `maxLimit` would also give. `lastId` is null
    // on the last page.
    async listMedusaIds(
      collection: CatalogCollection,
      before: Date,
      afterId: number,
    ): Promise<{ medusaIds: string[]; lastId: number | null }> {
      const action = `Listing ${collection}`
      const { status, json } = await request("GET", collection, {
        "where[archived][equals]": "false",
        "where[medusaUpdatedAt][less_than]": before.toISOString(),
        "where[id][greater_than]": String(afterId),
        depth: "0",
        limit: String(SWEEP_PAGE_SIZE),
        sort: "id",
        "select[medusaId]": "true",
      })
      if (status !== 200) fail(action, status, json)
      const docs = docsOf(action, json)
      const medusaIds = docs
        .map((doc) => doc.medusaId)
        .filter((id): id is string => typeof id === "string" && id !== "")
      if (docs.length > SWEEP_PAGE_SIZE) {
        throw new CmsError(
          `${action} returned more documents than asked for`,
          false,
        )
      }
      const last = docs.at(-1)?.id
      if (!hasNextPage(json)) return { medusaIds, lastId: null }
      if (typeof last !== "number") {
        throw new CmsError(`${action} returned a non-numeric id`, false)
      }
      return { medusaIds, lastId: last }
    },
  }
}

export type CmsClient = ReturnType<typeof createCmsClient>
