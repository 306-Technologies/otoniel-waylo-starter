import type CmsSyncModuleService from "../modules/cms-sync/service"
import type { EntityName } from "./entities"
import { isUniqueViolation } from "./errors"

export type ItemKey = { entity: EntityName; medusa_id: string }

// What an item looked like before it was reset, so a rolled-back workflow can put it back.
export type PreviousItem = {
  id: string
  status: "pending" | "retrying" | "synced" | "failed"
  attempts: number
  requested_at: string
  next_attempt_at: string | null
  last_error: string | null
}

export type RecordedItems = {
  item_ids: string[]
  created_ids: string[]
  previous: PreviousItem[]
  // The `requested_at` every reset or created item got. Compensation only undoes items that
  // still have it, so a change recorded since is kept.
  requested_at: string
}

type ItemRow = Awaited<
  ReturnType<CmsSyncModuleService["listCmsSyncItems"]>
>[number]

const iso = (value: Date | string | null): string | null =>
  value ? new Date(value).toISOString() : null

export const uniqueKeys = (keys: readonly ItemKey[]): ItemKey[] => {
  const seen = new Map<string, ItemKey>()
  for (const key of keys) {
    if (key.medusa_id) seen.set(`${key.entity}:${key.medusa_id}`, key)
  }
  return [...seen.values()]
}

/**
 * Queues records to send: one item each, reset to pending with no attempts, so the newest change
 * wins and a record is never queued twice (ADR 0019). This is one upsert per entity: reset the
 * rows that exist, create the rest. Two recorders creating the same item at once hit the unique
 * index; the loser resets the winner's rows instead. `keepQueued` leaves items that are already
 * pending or retrying alone, so queueing a record's missing links doesn't restart their backoff.
 */
export async function recordItems(
  service: CmsSyncModuleService,
  keys: readonly ItemKey[],
  {
    now = new Date(),
    keepQueued = false,
  }: { now?: Date; keepQueued?: boolean } = {},
): Promise<RecordedItems> {
  const result: RecordedItems = {
    item_ids: [],
    created_ids: [],
    previous: [],
    requested_at: now.toISOString(),
  }
  const unique = uniqueKeys(keys)
  const reset = {
    status: "pending" as const,
    attempts: 0,
    requested_at: now,
    next_attempt_at: now,
    last_error: null,
  }

  const resetRows = async (rows: ItemRow[]) => {
    const toReset = keepQueued
      ? rows.filter(
          (row) => row.status !== "pending" && row.status !== "retrying",
        )
      : rows
    if (!toReset.length) return
    await service.updateCmsSyncItems(
      toReset.map((row) => ({ id: row.id, ...reset })),
    )
    for (const row of toReset) {
      result.item_ids.push(row.id)
      result.previous.push({
        id: row.id,
        status: row.status,
        attempts: row.attempts,
        requested_at: new Date(row.requested_at).toISOString(),
        next_attempt_at: iso(row.next_attempt_at),
        last_error: row.last_error,
      })
    }
  }

  for (const entity of [...new Set(unique.map((key) => key.entity))]) {
    const ids = unique
      .filter((key) => key.entity === entity)
      .map((key) => key.medusa_id)
    const found = await service.listCmsSyncItems({ entity, medusa_id: ids })
    await resetRows(found)
    const known = new Set(found.map((row) => row.medusa_id))
    const missing = ids.filter((id) => !known.has(id))
    if (!missing.length) continue
    try {
      const created = await service.createCmsSyncItems(
        missing.map((medusa_id) => ({ entity, medusa_id, ...reset })),
      )
      for (const row of created) {
        result.item_ids.push(row.id)
        result.created_ids.push(row.id)
      }
    } catch (error) {
      // Another recorder created some of them first. The batch create rolled back as a whole,
      // so reset what now exists and create the rest one by one.
      if (!isUniqueViolation(error)) throw error
      const raced = await service.listCmsSyncItems({
        entity,
        medusa_id: missing,
      })
      await resetRows(raced)
      const nowKnown = new Set(raced.map((row) => row.medusa_id))
      for (const medusa_id of missing.filter((id) => !nowKnown.has(id))) {
        const [created] = await service.createCmsSyncItems([
          { entity, medusa_id, ...reset },
        ])
        result.item_ids.push(created.id)
        result.created_ids.push(created.id)
      }
    }
  }
  return result
}

/**
 * Undoes `recordItems` for a rolled-back workflow: deletes the items it created and puts reset
 * ones back, but only those whose `requested_at` is still the one it set. An item a newer change
 * has reset since keeps that change.
 */
export async function undoRecordItems(
  service: CmsSyncModuleService,
  recorded: Omit<RecordedItems, "item_ids">,
): Promise<void> {
  const requestedAt = new Date(recorded.requested_at)
  const ids = [
    ...recorded.created_ids,
    ...recorded.previous.map((item) => item.id),
  ]
  if (!ids.length) return
  const untouched = new Set(
    (
      await service.listCmsSyncItems(
        { id: ids, requested_at: requestedAt },
        { select: ["id"] },
      )
    ).map((row) => row.id),
  )
  const created = recorded.created_ids.filter((id) => untouched.has(id))
  if (created.length) await service.deleteCmsSyncItems(created)
  const previous = recorded.previous.filter((item) => untouched.has(item.id))
  if (previous.length) {
    await service.updateCmsSyncItems(
      previous.map((item) => ({
        ...item,
        requested_at: new Date(item.requested_at),
        next_attempt_at: item.next_attempt_at
          ? new Date(item.next_attempt_at)
          : null,
      })),
    )
  }
}
