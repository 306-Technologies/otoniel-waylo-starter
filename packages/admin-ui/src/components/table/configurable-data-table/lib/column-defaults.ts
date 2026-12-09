import type { HttpTypes } from "@medusajs/types"

import type { ColumnVisibility, ViewConfiguration } from "../types"

const DEFAULT_COLUMN_ORDER = 500

export type GetDefaultVisible = (column: HttpTypes.AdminColumn) => boolean

export const hasVisibleColumn = (visibility: ColumnVisibility) =>
  Object.values(visibility).some(Boolean)

// Columns with `context: "filter"` only feed filters and never render.
const isDisplayColumn = (column: HttpTypes.AdminColumn) =>
  column.context !== "filter"

/**
 * Columns shown before a view is saved: each column's `default_visible` (or
 * `getDefaultVisible`). If that leaves nothing to show, every display column
 * is shown, so the table never renders without columns.
 */
export const getInitialColumnVisibility = (
  columns: HttpTypes.AdminColumn[],
  getDefaultVisible?: GetDefaultVisible
): ColumnVisibility => {
  const defaults: ColumnVisibility = Object.fromEntries(
    columns.map((column) => [
      column.field,
      getDefaultVisible
        ? getDefaultVisible(column)
        : (column.default_visible ?? true),
    ])
  )

  if (hasVisibleColumn(defaults)) {
    return defaults
  }

  return Object.fromEntries(
    columns.map((column) => [column.field, isDisplayColumn(column)])
  )
}

export const getInitialColumnOrder = (columns: HttpTypes.AdminColumn[]) =>
  [...columns]
    .sort(
      (a, b) =>
        (a.default_order ?? DEFAULT_COLUMN_ORDER) -
        (b.default_order ?? DEFAULT_COLUMN_ORDER)
    )
    .map((column) => column.field)

export const getViewColumnVisibility = (
  view: ViewConfiguration,
  columns: HttpTypes.AdminColumn[]
): ColumnVisibility =>
  Object.fromEntries(
    columns.map((column) => [
      column.field,
      view.configuration.visible_columns.includes(column.field),
    ])
  )
