import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import type {
  CmsSyncItem,
  CmsSyncItemStatus,
  CmsSyncRun,
  CmsSyncStatus,
} from "@waylo-commerce/types"
import { cmsSyncConfig } from "../../cms-sync/config"
import { CMS_SYNC_MODULE } from "../../modules/cms-sync"
import type CmsSyncModuleService from "../../modules/cms-sync/service"

type ItemRow = Awaited<
  ReturnType<CmsSyncModuleService["listCmsSyncItems"]>
>[number]
type RunRow = Awaited<
  ReturnType<CmsSyncModuleService["listCmsSyncRuns"]>
>[number]

const ITEM_STATUSES: CmsSyncItemStatus[] = [
  "pending",
  "retrying",
  "synced",
  "failed",
]

const iso = (value: Date | string | null): string | null =>
  value ? new Date(value).toISOString() : null

const toItem = (row: ItemRow): CmsSyncItem => ({
  id: row.id,
  entity: row.entity,
  medusa_id: row.medusa_id,
  status: row.status,
  attempts: row.attempts,
  requested_at: new Date(row.requested_at).toISOString(),
  next_attempt_at: iso(row.next_attempt_at),
  last_attempt_at: iso(row.last_attempt_at),
  last_error: row.last_error,
  updated_at: new Date(row.updated_at).toISOString(),
})

export const toRun = (row: RunRow): CmsSyncRun => ({
  id: row.id,
  status: row.status,
  entity: row.entity,
  phase: row.phase,
  queued: row.queued,
  started_at: new Date(row.started_at).toISOString(),
  finished_at: iso(row.finished_at),
  last_error: row.last_error,
})

const service = (container: MedusaContainer) =>
  container.resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)

export async function retrieveCmsSyncStatus(
  container: MedusaContainer,
): Promise<CmsSyncStatus> {
  const sync = service(container)
  const counts = await Promise.all(
    ITEM_STATUSES.map(async (status) => {
      const [, count] = await sync.listAndCountCmsSyncItems(
        { status },
        { take: 1, select: ["id"] },
      )
      return [status, count] as const
    }),
  )
  const [run] = await sync.listCmsSyncRuns(
    {},
    { take: 1, order: { started_at: "DESC" } },
  )
  const byStatus = Object.fromEntries(counts)
  return {
    configured: cmsSyncConfig() !== null,
    counts: {
      pending: byStatus.pending ?? 0,
      retrying: byStatus.retrying ?? 0,
      synced: byStatus.synced ?? 0,
      failed: byStatus.failed ?? 0,
    },
    run: run ? toRun(run) : null,
  }
}

export async function retrieveCmsSyncRun(
  container: MedusaContainer,
  id: string,
): Promise<CmsSyncRun> {
  const [run] = await service(container).listCmsSyncRuns({ id })
  if (!run) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Full sync with id ${id} was not found`,
    )
  }
  return toRun(run)
}

export async function listCmsSyncItems(
  container: MedusaContainer,
  filters: { id?: string[]; status?: CmsSyncItemStatus[] },
  pagination: { skip: number; take?: number },
): Promise<{ items: CmsSyncItem[]; count: number }> {
  const [rows, count] = await service(container).listAndCountCmsSyncItems(
    {
      ...(filters.id ? { id: filters.id } : {}),
      ...(filters.status?.length ? { status: filters.status } : {}),
    },
    {
      skip: pagination.skip,
      take: pagination.take,
      order: { updated_at: "DESC" },
    },
  )
  return { items: rows.map(toItem), count }
}

export async function retrieveCmsSyncItem(
  container: MedusaContainer,
  id: string,
): Promise<CmsSyncItem> {
  const {
    items: [item],
  } = await listCmsSyncItems(container, { id: [id] }, { skip: 0, take: 1 })
  if (!item) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Sync item with id ${id} was not found`,
    )
  }
  return item
}
