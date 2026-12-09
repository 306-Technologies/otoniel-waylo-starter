import type { HttpTypes } from "@medusajs/types"
import type { ReactNode } from "react"

import { getNestedValue } from "./value-utils"

/**
 * Renders one cell. `value` is the column's field value, or the whole row for
 * computed columns.
 */
export type CellRenderer = (
  value: unknown,
  row: unknown,
  column: HttpTypes.AdminColumn
) => ReactNode

const cellRenderers = new Map<string, CellRenderer>()

/**
 * Registers a renderer for a render mode. Plugins use this for the render
 * modes their `/admin/views/<entity>/columns` routes declare.
 */
export const registerCellRenderer = (type: string, renderer: CellRenderer) => {
  cellRenderers.set(type, renderer)
}

export const findCellRenderer = (type: string | undefined) =>
  type ? cellRenderers.get(type) : undefined

/** Render mode for a column: computed type first, then the declared mode. */
export const getColumnRenderType = (column: HttpTypes.AdminColumn) =>
  column.computed?.type ?? column.render_mode

export const getColumnValue = (row: unknown, column: HttpTypes.AdminColumn) =>
  column.computed ? row : getNestedValue(row, column.field)
