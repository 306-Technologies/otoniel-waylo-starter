import type { HttpTypes } from "@medusajs/types"

import type { ColumnAdapter } from "./table-adapters"

/** Column-level tweaks that do not depend on the row type. */
type EntityColumnAdapter = Omit<ColumnAdapter<never>, "transformCellValue">

const isStatusColumn = (column: HttpTypes.AdminColumn) =>
  column.render_mode === "status" || column.semantic_type === "status"

export const orderColumnAdapter: EntityColumnAdapter = {
  getColumnAlignment: (column) => {
    if (column.render_mode === "currency" || column.field === "total") {
      return "right"
    }

    if (isStatusColumn(column) || column.render_mode === "country_code") {
      return "center"
    }

    return "left"
  },
}

export const productColumnAdapter: EntityColumnAdapter = {
  getColumnAlignment: (column) =>
    column.render_mode === "currency" ? "right" : "left",
}

export const customerColumnAdapter: EntityColumnAdapter = {
  getColumnAlignment: (column) => {
    if (column.field === "orders_count" || column.render_mode === "currency") {
      return "right"
    }

    return isStatusColumn(column) ? "center" : "left"
  },
}

const ENTITY_COLUMN_ADAPTERS: Record<string, EntityColumnAdapter> = {
  orders: orderColumnAdapter,
  products: productColumnAdapter,
  customers: customerColumnAdapter,
}

/** Default column adapter for a core entity, if there is one. */
export const getEntityColumnAdapter = <TData>(
  entity: string
): ColumnAdapter<TData> | undefined => ENTITY_COLUMN_ADAPTERS[entity]
