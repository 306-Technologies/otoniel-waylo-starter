import type { HttpTypes } from "@medusajs/types"
import type {
  DataTableCommand,
  DataTableEmptyStateProps,
  DataTableFilter,
  useDataTable,
} from "@medusajs/ui"
import type { ReactNode } from "react"

import type {
  ColumnVisibility,
  ConfigurableTableData,
  ConfigurableTableQuery,
} from "../types"
import type { GetDefaultVisible } from "./column-defaults"

export type ColumnAlignment = "left" | "center" | "right"

/** A column of any value type, exactly as `useDataTable` accepts it. */
export type TableColumnDef<TData> = Parameters<
  typeof useDataTable<TData>
>[0]["columns"][number]

/** Per-entity tweaks applied to columns generated from the columns API. */
export type ColumnAdapter<TData> = {
  getColumnAlignment?: (column: HttpTypes.AdminColumn) => ColumnAlignment
  getColumnName?: (column: HttpTypes.AdminColumn) => string | undefined
  /** Return `null` to fall back to the column's cell renderer. */
  transformCellValue?: (
    value: unknown,
    row: TData,
    column: HttpTypes.AdminColumn
  ) => ReactNode | null
  getSortable?: (column: HttpTypes.AdminColumn) => boolean
  getHideable?: (column: HttpTypes.AdminColumn) => boolean
  getDefaultVisible?: GetDefaultVisible
}

/** How a configurable table fetches and displays one entity. */
export type TableAdapter<TData> = {
  /** Entity whose columns come from `/admin/views/<entity>/columns`. */
  entity: string
  /**
   * Key saved views are stored under. Defaults to `entity`; set it when the
   * same entity appears in more than one table that needs its own views.
   */
  configKey?: string
  entityName?: string
  /** Called inside the table with the required fields and URL params. */
  useData: (
    fields: string,
    params: ConfigurableTableQuery
  ) => ConfigurableTableData<TData>
  getRowId?: (row: TData) => string
  getRowHref?: (row: TData) => string | undefined
  filters?: DataTableFilter[]
  /**
   * Replaces the columns generated from the columns API, e.g. to reuse a
   * plugin's hand-written column definitions. Column ids must match the API
   * column fields so visibility and order are saved.
   */
  getColumns?: (
    apiColumns: HttpTypes.AdminColumn[],
    context: { visibleColumns: ColumnVisibility }
  ) => TableColumnDef<TData>[]
  /** Post-processes the resolved columns, e.g. to append a row-actions column. */
  extendColumns?: (
    columns: TableColumnDef<TData>[],
    apiColumns: HttpTypes.AdminColumn[]
  ) => TableColumnDef<TData>[]
  columnAdapter?: ColumnAdapter<TData>
  emptyState?: DataTableEmptyStateProps
  pageSize?: number
  /** Caps the page-size options for list routes with a lower `limit` max. */
  maxPageSize?: number
  queryPrefix?: string
  /** Disable saved views for entities without a columns endpoint. */
  enableViewConfiguration?: boolean
  /** Hide the search box for list routes that do not accept `q`. */
  enableSearch?: boolean
  enableRowSelection?: boolean
  /** Limits which rows can be selected when row selection is enabled. */
  isRowSelectable?: (row: TData) => boolean
  /** Bulk actions on the selected rows; the selection clears afterwards. */
  commands?: DataTableCommand[]
}

type IdentifiedRow = { id: string }

const hasId = (row: unknown): row is IdentifiedRow =>
  typeof row === "object" &&
  row !== null &&
  "id" in row &&
  typeof row.id === "string"

export const getDefaultRowId = (row: unknown) => (hasId(row) ? row.id : "")

export function createTableAdapter<TData>(
  adapter: TableAdapter<TData>
): TableAdapter<TData> {
  return {
    getRowId: getDefaultRowId,
    pageSize: 20,
    queryPrefix: "",
    ...adapter,
  }
}

const getColumnId = <TData>(column: TableColumnDef<TData>) => {
  if ("id" in column && typeof column.id === "string") {
    return column.id
  }

  return "accessorKey" in column && typeof column.accessorKey === "string"
    ? column.accessorKey
    : undefined
}

/** Turns off hiding for columns the columns API marks `hideable: false`. */
export function lockUnhideableColumns<TData>(
  columns: TableColumnDef<TData>[],
  apiColumns: HttpTypes.AdminColumn[]
): TableColumnDef<TData>[] {
  const locked = new Set(
    apiColumns.filter((column) => !column.hideable).map((column) => column.field)
  )

  return columns.map((column) => {
    const id = getColumnId(column)

    return id && locked.has(id) ? { ...column, enableHiding: false } : column
  })
}
