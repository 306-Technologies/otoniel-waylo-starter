import { createSelectFilter } from "@waylo-commerce/admin-ui"
import { ACTION_LABELS, OUTCOME_LABELS } from "../labels"
import type {
  ImportProductAction,
  ImportProductOutcome,
} from "../types"

export const PRODUCT_ACTIONS: ImportProductAction[] = [
  "create",
  "update",
  "skip",
  "error",
]
export const PRODUCT_OUTCOMES: ImportProductOutcome[] = [
  "pending",
  "created",
  "updated",
  "skipped",
  "failed",
]

// Only filters `GET /admin/imports/:id/products` accepts. The result
// filter only exists once the import started.
export const createImportProductFilters = (started: boolean) => [
  createSelectFilter(
    "action",
    "Plan",
    PRODUCT_ACTIONS.map((value) => ({
      label: ACTION_LABELS[value].label,
      value,
    })),
  ),
  ...(started
    ? [
        createSelectFilter(
          "outcome",
          "Result",
          PRODUCT_OUTCOMES.map((value) => ({
            label: OUTCOME_LABELS[value].label,
            value,
          })),
        ),
      ]
    : []),
]
