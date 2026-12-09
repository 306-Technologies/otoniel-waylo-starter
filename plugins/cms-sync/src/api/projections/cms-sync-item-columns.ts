import type { HttpTypes } from "@medusajs/framework/types"

type ColumnInput = Pick<HttpTypes.AdminColumn, "field" | "name"> &
  Partial<
    Pick<
      HttpTypes.AdminColumn,
      "data_type" | "category" | "sortable" | "hideable" | "default_visible"
    >
  >

// Array order is the default column order.
const defineColumns = (inputs: ColumnInput[]): HttpTypes.AdminColumn[] =>
  inputs.map((input, index) => ({
    id: input.field,
    field: input.field,
    name: input.name,
    data_type: input.data_type ?? "string",
    category: input.category ?? "field",
    sortable: input.sortable ?? false,
    hideable: input.hideable ?? true,
    default_visible: input.default_visible ?? true,
    default_order: (index + 1) * 100,
    context: "display",
  }))

// Columns of the admin CMS sync records table. Fields match the column ids in
// src/admin/features/cms-sync/tables/columns.tsx. None is sortable: the list
// route always returns the most recently changed item first.
export const adminCmsSyncItemColumns = defineColumns([
  {
    field: "status",
    name: "Status",
    data_type: "enum",
    category: "status",
    hideable: false,
  },
  { field: "record", name: "Record", category: "relationship" },
  {
    field: "attempts",
    name: "Attempts",
    data_type: "number",
    category: "metric",
  },
  { field: "last_error", name: "Last error" },
  {
    field: "requested_at",
    name: "Changed",
    data_type: "date",
    category: "timestamp",
  },
  {
    field: "last_attempt_at",
    name: "Last attempt",
    data_type: "date",
    category: "timestamp",
    default_visible: false,
  },
  {
    field: "next_attempt_at",
    name: "Next try",
    data_type: "date",
    category: "timestamp",
    default_visible: false,
  },
  {
    field: "updated_at",
    name: "Updated",
    data_type: "date",
    category: "timestamp",
    default_visible: false,
  },
])
