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

// Columns of the admin quotes table. Fields match the column ids in
// src/admin/features/quotes/tables/columns.tsx. Sortable ones are the quote's
// own fields in `adminQuoteFields`, which the list route allows in `?order=`;
// linked fields (draft order, company, customer) can't be sorted on.
export const adminQuoteColumns = defineColumns([
  {
    field: "draft_order.display_id",
    name: "Quote",
    category: "identifier",
    hideable: false,
  },
  { field: "company.name", name: "Company", category: "relationship" },
  { field: "customer.email", name: "Buyer", category: "relationship" },
  { field: "status", name: "Status", data_type: "enum", category: "status" },
  {
    field: "draft_order.total",
    name: "Total",
    data_type: "currency",
    category: "metric",
  },
  {
    field: "expires_at",
    name: "Expires",
    data_type: "date",
    category: "timestamp",
    sortable: true,
  },
  {
    field: "created_at",
    name: "Requested",
    data_type: "date",
    category: "timestamp",
    sortable: true,
  },
  {
    field: "accepted_at",
    name: "Accepted",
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
])
