import type { ImportProductAction, ImportProductOutcome, ImportStatus } from "./types"

type BadgeColor = "green" | "red" | "blue" | "orange" | "grey" | "purple"

export const STATUS_LABELS: Record<ImportStatus, { label: string; color: BadgeColor }> = {
  mapping: { label: "Needs mapping", color: "orange" },
  previewed: { label: "Ready to import", color: "blue" },
  running: { label: "Importing", color: "purple" },
  completed: { label: "Completed", color: "green" },
  canceled: { label: "Canceled", color: "grey" },
  failed: { label: "Failed", color: "red" },
}

export const ACTION_LABELS: Record<ImportProductAction, { label: string; color: BadgeColor }> = {
  create: { label: "New", color: "green" },
  update: { label: "Update", color: "blue" },
  skip: { label: "Skip", color: "grey" },
  error: { label: "Can't import", color: "red" },
}

export const OUTCOME_LABELS: Record<ImportProductOutcome, { label: string; color: BadgeColor }> = {
  pending: { label: "Pending", color: "grey" },
  created: { label: "Created", color: "green" },
  updated: { label: "Updated", color: "blue" },
  skipped: { label: "Skipped", color: "grey" },
  failed: { label: "Failed", color: "red" },
}
