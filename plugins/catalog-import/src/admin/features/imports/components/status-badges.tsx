import { StatusBadge } from "@medusajs/ui"
import { ACTION_LABELS, OUTCOME_LABELS, STATUS_LABELS } from "../labels"
import type { ImportProductAction, ImportProductOutcome, ImportStatus } from "../types"

export const ImportStatusBadge = ({ status }: { status: ImportStatus }) => (
  <StatusBadge color={STATUS_LABELS[status].color}>{STATUS_LABELS[status].label}</StatusBadge>
)

export const ProductActionBadge = ({ action }: { action: ImportProductAction }) => (
  <StatusBadge color={ACTION_LABELS[action].color}>{ACTION_LABELS[action].label}</StatusBadge>
)

export const ProductOutcomeBadge = ({ outcome }: { outcome: ImportProductOutcome }) => (
  <StatusBadge color={OUTCOME_LABELS[outcome].color}>{OUTCOME_LABELS[outcome].label}</StatusBadge>
)
