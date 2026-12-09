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

// Columns of the admin approval requests table. Fields match the column ids in
// src/admin/features/approval-requests/tables/columns.tsx. Sortable ones must
// be in `approvalRequestFields`, which the list route allows in `?order=`.
export const adminApprovalRequestColumns = defineColumns([
  { field: "requested_by", name: "Requested by", hideable: false },
  { field: "status", name: "Status", data_type: "enum", category: "status" },
  { field: "reasons", name: "Why" },
  {
    field: "cart_total",
    name: "Total",
    data_type: "currency",
    category: "metric",
    sortable: true,
  },
  { field: "approvals_count", name: "Approvals", data_type: "number" },
  {
    field: "created_at",
    name: "Requested",
    data_type: "date",
    category: "timestamp",
    sortable: true,
  },
  {
    field: "expires_at",
    name: "Expires",
    data_type: "date",
    category: "timestamp",
    sortable: true,
    default_visible: false,
  },
  {
    field: "updated_at",
    name: "Updated",
    data_type: "date",
    category: "timestamp",
    sortable: true,
    default_visible: false,
  },
  { field: "currency_code", name: "Currency", default_visible: false },
])
