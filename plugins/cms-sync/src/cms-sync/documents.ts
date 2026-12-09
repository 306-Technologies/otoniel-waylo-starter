import type { CmsDocument } from "./client"
import type { Links, PayloadIdOf, PreparedRecord } from "./entities"

// docs/specs/content/catalog.md, "Writing". `readAt` is when the sender started reading the
// record from Medusa, taken before the Query read, so a later read always wins in the CMS.

export type UpsertResult =
  { ok: true; document: CmsDocument } | { ok: false; missing: Links }

// A record is only written once every link is in the CMS, so a link is never written as null
// over one an earlier sync set. Otherwise the caller queues the missing links and retries.
// Every write that isn't an archive un-archives, so a restored record comes back.
export const upsertDocument = (
  record: PreparedRecord,
  readAt: Date,
  payloadIdOf: PayloadIdOf,
): UpsertResult => {
  const missing = record.links
    .map(({ entity, medusaIds }) => ({
      entity,
      medusaIds: medusaIds.filter((id) => payloadIdOf(entity, id) === null),
    }))
    .filter((link) => link.medusaIds.length)
  if (missing.length) return { ok: false, missing }
  return {
    ok: true,
    document: {
      ...record.toDocument(payloadIdOf),
      medusaUpdatedAt: readAt.toISOString(),
      archived: false,
      archivedAt: null,
    },
  }
}

export const archiveDocument = (
  readAt: Date,
  deletedAt: Date | null,
): CmsDocument => ({
  medusaUpdatedAt: readAt.toISOString(),
  archived: true,
  archivedAt: (deletedAt ?? readAt).toISOString(),
})
