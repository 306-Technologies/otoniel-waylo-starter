import type { HttpTypes } from "@medusajs/types"
import { createDataTableColumnHelper } from "@medusajs/ui"
import { useMemo } from "react"

import { getCellRenderer, getColumnValue } from "../lib/cell-renderers"
import type {
  ColumnAdapter,
  ColumnAlignment,
  TableColumnDef,
} from "../lib/table-adapters"

const RIGHT_ALIGNED_FIELD_PARTS = ["total", "amount", "price", "quantity", "count"]

const getDefaultColumnAlignment = (
  column: HttpTypes.AdminColumn
): ColumnAlignment => {
  if (column.render_mode === "currency" || column.data_type === "currency") {
    return "right"
  }

  if (column.data_type === "number" && column.category !== "identifier") {
    return "right"
  }

  if (RIGHT_ALIGNED_FIELD_PARTS.some((part) => column.field.includes(part))) {
    return "right"
  }

  if (column.render_mode === "country_code") {
    return "center"
  }

  return "left"
}

/** Builds DataTable columns from the columns API, honouring an adapter. */
export function useConfigurableTableColumns<TData>(
  apiColumns: HttpTypes.AdminColumn[] | undefined,
  adapter?: ColumnAdapter<TData>
): TableColumnDef<TData>[] {
  return useMemo(() => {
    if (!apiColumns?.length) {
      return []
    }

    const columnHelper = createDataTableColumnHelper<TData>()

    return apiColumns.map((apiColumn) => {
      const renderer = getCellRenderer(apiColumn)
      const name = adapter?.getColumnName?.(apiColumn) ?? apiColumn.name
      const align =
        adapter?.getColumnAlignment?.(apiColumn) ??
        getDefaultColumnAlignment(apiColumn)

      // Built as a variable so `enableHiding`, which TanStack honours but the
      // DataTable helper's option type omits, passes through.
      const options = {
        id: apiColumn.field,
        header: name,
        cell: ({ getValue, row }: { getValue: () => unknown; row: { original: TData } }) => {
          const value = getValue()
          const transformed = adapter?.transformCellValue?.(
            value,
            row.original,
            apiColumn
          )

          return transformed ?? renderer(value, row.original, apiColumn)
        },
        meta: { name, column: apiColumn },
        enableHiding: adapter?.getHideable?.(apiColumn) ?? apiColumn.hideable,
        enableSorting: adapter?.getSortable?.(apiColumn) ?? apiColumn.sortable,
        sortLabel: name,
        sortAscLabel: `Sort ${name} ascending`,
        sortDescLabel: `Sort ${name} descending`,
        align,
      }

      return columnHelper.accessor(
        (row: TData) => getColumnValue(row, apiColumn),
        options
      )
    })
  }, [apiColumns, adapter])
}
