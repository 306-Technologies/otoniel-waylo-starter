import { createRadioFilter } from "@waylo-commerce/admin-ui"
import type { CmsSyncItemStatus } from "../types"

export type CmsSyncItemFilter = "attention" | "all" | CmsSyncItemStatus

const OPTIONS: { value: CmsSyncItemFilter; label: string }[] = [
  { value: "attention", label: "Failed and retrying" },
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "synced", label: "Synced" },
]

export const isCmsSyncItemFilter = (
  value: unknown,
): value is CmsSyncItemFilter =>
  OPTIONS.some((option) => option.value === value)

/** The status sent to `GET /admin/cms-sync/items` (repeated keys); none means all. */
export const statusesFor = (
  filter: CmsSyncItemFilter,
): CmsSyncItemStatus[] | undefined => {
  if (filter === "all") return undefined
  if (filter === "attention") return ["failed", "retrying"]
  return [filter]
}

// Only filters `GET /admin/cms-sync/items` accepts. Without a value the
// table shows failed and retrying items, as the section always has.
export const cmsSyncItemFilters = [
  createRadioFilter("status", "Status", OPTIONS),
]
