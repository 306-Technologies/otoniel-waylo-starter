import type { HttpTypes } from "@medusajs/types"

import type {
  ColumnVisibility,
  FilterValues,
  TableConfiguration,
  ViewConfiguration,
} from "../types"
import {
  getInitialColumnOrder,
  getInitialColumnVisibility,
  type GetDefaultVisible,
} from "./column-defaults"

type ConfigurationDiffInput = {
  current: TableConfiguration
  visibleColumns: ColumnVisibility
  columnOrder: string[]
  activeView: ViewConfiguration | null
  apiColumns: HttpTypes.AdminColumn[] | undefined
  getDefaultVisible?: GetDefaultVisible
}

const isSameJson = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b)

const hasFilterChanges = (current: FilterValues, saved: FilterValues) =>
  [...new Set([...Object.keys(current), ...Object.keys(saved)])].some(
    (key) => !isSameJson(current[key], saved[key])
  )

const getVisibleFields = (visibility: ColumnVisibility) =>
  Object.entries(visibility)
    .filter(([, isVisible]) => isVisible)
    .map(([field]) => field)
    .sort()

/**
 * Whether the table differs from the active view, or from the column
 * defaults when no view is active. Drives the Clear and Save controls.
 */
export const hasConfigurationChanged = ({
  current,
  visibleColumns,
  columnOrder,
  activeView,
  apiColumns,
  getDefaultVisible,
}: ConfigurationDiffInput) => {
  const currentVisible = getVisibleFields(visibleColumns)

  if (activeView) {
    const saved = activeView.configuration

    return (
      hasFilterChanges(current.filters, saved.filters ?? {}) ||
      !isSameJson(current.sorting ?? undefined, saved.sorting ?? undefined) ||
      current.search !== (saved.search ?? "") ||
      !isSameJson(currentVisible, [...saved.visible_columns].sort()) ||
      !isSameJson(columnOrder, saved.column_order)
    )
  }

  if (
    Object.keys(current.filters).length > 0 ||
    current.sorting !== null ||
    current.search !== ""
  ) {
    return true
  }

  if (!apiColumns || !Object.keys(visibleColumns).length) {
    return false
  }

  const defaultVisible = getVisibleFields(
    getInitialColumnVisibility(apiColumns, getDefaultVisible)
  )

  return (
    !isSameJson(currentVisible, defaultVisible) ||
    !isSameJson(columnOrder, getInitialColumnOrder(apiColumns))
  )
}
