import type { HttpTypes } from "@medusajs/types"
import { useCallback, useMemo, useState } from "react"

import {
  getInitialColumnOrder,
  getInitialColumnVisibility,
  getViewColumnVisibility,
  hasVisibleColumn,
  type GetDefaultVisible,
} from "../lib/column-defaults"
import type { ColumnVisibility, CurrentColumns, ViewConfiguration } from "../types"

const SELECT_COLUMN_ID = "select"

/**
 * Column visibility and order for a configurable table. State is seeded from
 * the active view (or column defaults) through `applyView`; user toggles stay
 * local until a view is saved.
 */
export function useColumnState(
  apiColumns: HttpTypes.AdminColumn[] | undefined,
  getDefaultVisible?: GetDefaultVisible
) {
  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>({})
  const [columnOrder, setColumnOrder] = useState<string[]>([])

  const currentColumns = useMemo<CurrentColumns>(
    () => ({
      visible: Object.entries(visibleColumns)
        .filter(([, isVisible]) => isVisible)
        .map(([field]) => field),
      order: columnOrder,
    }),
    [visibleColumns, columnOrder]
  )

  const handleColumnVisibilityChange = useCallback(
    (visibility: ColumnVisibility) => {
      const fields = (apiColumns ?? []).map((column) => column.field)
      const hasVisibleColumn = Object.values(visibility).some(Boolean)

      setVisibleColumns(visibility)

      if (!hasVisibleColumn && apiColumns?.length) {
        setColumnOrder(getInitialColumnOrder(apiColumns))
        return
      }

      // A column shown for the first time is appended so it is part of the
      // saved order; the row-selection column is never persisted.
      setColumnOrder((order) => [
        ...order.filter((field) => field !== SELECT_COLUMN_ID),
        ...fields.filter(
          (field) => visibility[field] === true && !order.includes(field)
        ),
      ])
    },
    [apiColumns]
  )

  const applyView = useCallback(
    (view: ViewConfiguration | null, columns: HttpTypes.AdminColumn[]) => {
      const viewVisibility = view && getViewColumnVisibility(view, columns)

      // A view whose columns no longer exist shows the defaults, not an
      // empty table.
      if (view && viewVisibility && hasVisibleColumn(viewVisibility)) {
        setVisibleColumns(viewVisibility)
        setColumnOrder(
          view.configuration.column_order.length
            ? view.configuration.column_order
            : getInitialColumnOrder(columns)
        )
        return
      }

      setVisibleColumns(getInitialColumnVisibility(columns, getDefaultVisible))
      setColumnOrder(getInitialColumnOrder(columns))
    },
    [getDefaultVisible]
  )

  return {
    visibleColumns,
    columnOrder,
    currentColumns,
    setColumnOrder,
    handleColumnVisibilityChange,
    applyView,
  }
}
