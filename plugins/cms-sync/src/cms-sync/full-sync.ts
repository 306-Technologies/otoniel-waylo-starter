import { CmsError, type CmsClient } from "./client"
import { SYNC_ENTITIES, syncEntity, type EntityName } from "./entities"
import { storedMessage, type OnUnexpected } from "./errors"
import { idOf, type CatalogReader } from "./query"
import type { ItemKey } from "./record-items"

// Medusa records queued per page.
export const RECORDS_PAGE_SIZE = 500

export type RunState = {
  status: "running" | "completed" | "failed"
  entity: EntityName
  phase: "records" | "sweep"
  cursor: number
  started_at: string
  finished_at: string | null
  last_error: string | null
}

export type RunPage = { items: ItemKey[]; next: RunState }

const nextEntity = (entity: EntityName): EntityName | null => {
  const index = SYNC_ENTITIES.findIndex((item) => item.name === entity)
  return SYNC_ENTITIES[index + 1]?.name ?? null
}

/**
 * One page of a full sync (docs/specs/content/catalog.md, "Full sync"). For each entity, in
 * registry order so links come first:
 * - `records` queues every Medusa record, deleted ones included, so restores and deletes that
 *   sent no event are reconciled when each item is sent;
 * - `sweep` queues CMS documents that aren't archived, were last written before the run started,
 *   and that Medusa has no record of at all. Sending those archives them. A record created during
 *   the run was written after `started_at`, so it is never swept.
 * Items are sent by the job like any other change, under the same per-record lock.
 */
export async function collectRunPage(
  reader: CatalogReader,
  client: CmsClient,
  run: RunState,
  now: Date = new Date(),
  onUnexpected?: OnUnexpected,
): Promise<RunPage> {
  const entity = syncEntity(run.entity)
  try {
    if (run.phase === "records") {
      const rows = await reader.rows({
        entity: entity.queryEntity,
        fields: ["id"],
        withDeleted: true,
        skip: run.cursor,
        take: RECORDS_PAGE_SIZE,
      })
      const ids = rows.map(idOf).filter((id): id is string => id !== null)
      const items = ids.map((medusa_id) => ({ entity: run.entity, medusa_id }))
      const next: RunState =
        rows.length === RECORDS_PAGE_SIZE
          ? { ...run, cursor: run.cursor + rows.length, last_error: null }
          : { ...run, phase: "sweep", cursor: 0, last_error: null }
      return { items, next }
    }

    const page = await client.listMedusaIds(
      entity.collection,
      new Date(run.started_at),
      run.cursor,
    )
    const known = page.medusaIds.length
      ? await reader.rows({
          entity: entity.queryEntity,
          fields: ["id"],
          ids: page.medusaIds,
          withDeleted: true,
        })
      : []
    const inMedusa = new Set(known.map(idOf))
    const items = page.medusaIds
      .filter((id) => !inMedusa.has(id))
      .map((medusa_id) => ({ entity: run.entity, medusa_id }))
    if (page.lastId !== null) {
      return { items, next: { ...run, cursor: page.lastId, last_error: null } }
    }
    const following = nextEntity(run.entity)
    return {
      items,
      next: following
        ? {
            ...run,
            entity: following,
            phase: "records",
            cursor: 0,
            last_error: null,
          }
        : {
            ...run,
            status: "completed",
            finished_at: now.toISOString(),
            last_error: null,
          },
    }
  } catch (error) {
    // A CMS refusal that won't change on a retry ends the run; anything else is tried again on
    // the next job run from the same place.
    const message = storedMessage(error, onUnexpected)
    const fatal = error instanceof CmsError && !error.retryable
    return {
      items: [],
      next: fatal
        ? {
            ...run,
            status: "failed",
            finished_at: now.toISOString(),
            last_error: message,
          }
        : { ...run, last_error: message },
    }
  }
}
