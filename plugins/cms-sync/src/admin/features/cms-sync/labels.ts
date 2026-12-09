import type { CmsSyncEntity, CmsSyncItemStatus, CmsSyncRun } from "./types"

type BadgeColor = "green" | "orange" | "red" | "grey" | "blue"

export const ITEM_STATUS_LABELS: Record<
  CmsSyncItemStatus,
  { label: string; color: BadgeColor }
> = {
  pending: { label: "Pending", color: "blue" },
  retrying: { label: "Retrying", color: "orange" },
  synced: { label: "Synced", color: "green" },
  failed: { label: "Failed", color: "red" },
}

export const RUN_STATUS_LABELS: Record<
  CmsSyncRun["status"],
  { label: string; color: BadgeColor }
> = {
  running: { label: "Running", color: "blue" },
  completed: { label: "Completed", color: "green" },
  failed: { label: "Failed", color: "red" },
}

export const ENTITY_LABELS: Record<CmsSyncEntity, string> = {
  product: "Product",
  category: "Category",
  collection: "Collection",
}

// Plural labels for "Queueing categories".
export const ENTITY_PLURALS: Record<CmsSyncEntity, string> = {
  product: "products",
  category: "categories",
  collection: "collections",
}

// Where each record lives in the admin.
export const recordPath = (entity: CmsSyncEntity, id: string) => {
  const encoded = encodeURIComponent(id)
  switch (entity) {
    case "product":
      return `/products/${encoded}`
    case "category":
      return `/categories/${encoded}`
    case "collection":
      return `/collections/${encoded}`
  }
}

export const runProgress = (run: CmsSyncRun): string => {
  if (run.status !== "running") return `${run.queued} records queued`
  const entities = ENTITY_PLURALS[run.entity]
  return run.phase === "records"
    ? `Queueing ${entities} (${run.queued} queued)`
    : `Checking for deleted ${entities} (${run.queued} queued)`
}
