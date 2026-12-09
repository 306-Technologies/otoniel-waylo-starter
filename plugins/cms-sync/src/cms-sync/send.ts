import { z } from "@medusajs/framework/zod"
import { CmsError, type CmsClient } from "./client"
import { archiveDocument, upsertDocument } from "./documents"
import { syncEntity, type EntityName, type PayloadIdOf } from "./entities"
import { storedMessage, type OnUnexpected } from "./errors"
import { deletedAtOf, type CatalogReader } from "./query"
import type { ItemKey } from "./record-items"

export type SendResult =
  | { ok: true; archived: boolean }
  | { ok: false; retryable: boolean; error: string; missing: ItemKey[] }

const failure = (error: unknown, onUnexpected?: OnUnexpected): SendResult => {
  if (error instanceof CmsError) {
    return {
      ok: false,
      retryable: error.retryable,
      error: error.message,
      missing: [],
    }
  }
  // A row that doesn't fit its entity's schema won't fit on a retry either.
  if (error instanceof z.ZodError) {
    return {
      ok: false,
      retryable: false,
      error:
        `The record doesn't have the fields the sync expects: ${z.prettifyError(error)}`.slice(
          0,
          500,
        ),
      missing: [],
    }
  }
  return {
    ok: false,
    retryable: true,
    error: storedMessage(error, onUnexpected),
    missing: [],
  }
}

/**
 * One attempt at one record (docs/specs/content/catalog.md, "Writing"). `readAt` is taken before
 * the Query read. A live record is upserted once its links are in the CMS; a deleted or missing
 * one is archived. Live and deleted rows are read separately, so a live record's deleted
 * variants and options are never written.
 */
export async function sendRecord({
  reader,
  client,
  entity: name,
  medusaId,
  readAt,
  onUnexpected,
}: {
  reader: CatalogReader
  client: CmsClient
  entity: EntityName
  medusaId: string
  readAt: Date
  onUnexpected?: OnUnexpected
}): Promise<SendResult> {
  const entity = syncEntity(name)
  try {
    const [row] = await reader.rows({
      entity: entity.queryEntity,
      fields: entity.fields,
      ids: [medusaId],
    })
    if (!row) {
      const [deleted] = await reader.rows({
        entity: entity.queryEntity,
        fields: ["id", "deleted_at"],
        ids: [medusaId],
        withDeleted: true,
      })
      await client.archive(
        entity.collection,
        medusaId,
        archiveDocument(readAt, deletedAtOf(deleted)),
      )
      return { ok: true, archived: true }
    }

    const record = entity.prepare(row)
    const found = new Map<EntityName, Map<string, number>>()
    for (const link of record.links) {
      if (!link.medusaIds.length) continue
      found.set(
        link.entity,
        await client.payloadIds(
          syncEntity(link.entity).collection,
          link.medusaIds,
        ),
      )
    }
    const payloadIdOf: PayloadIdOf = (linked, id) =>
      found.get(linked)?.get(id) ?? null
    const result = upsertDocument(record, readAt, payloadIdOf)
    if (!result.ok) {
      const missing = result.missing.flatMap((link) =>
        link.medusaIds.map((medusa_id) => ({ entity: link.entity, medusa_id })),
      )
      return {
        ok: false,
        retryable: true,
        error: `Waiting for linked records to reach the CMS: ${missing
          .map((key) => `${key.entity} ${key.medusa_id}`)
          .join(", ")}`.slice(0, 500),
        missing,
      }
    }
    await client.upsert(entity.collection, medusaId, result.document)
    return { ok: true, archived: false }
  } catch (error) {
    return failure(error, onUnexpected)
  }
}
