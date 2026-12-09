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

// Columns of the admin companies table. Fields match the column ids in
// src/admin/features/companies/tables/columns.tsx. Sortable ones must be in
// `adminCompanyFields`, which the list route allows in `?order=`.
export const adminCompanyColumns = defineColumns([
  { field: "name", name: "Name", sortable: true, hideable: false },
  { field: "email", name: "Email", sortable: true },
  { field: "status", name: "Status", data_type: "enum", category: "status" },
  { field: "currency_code", name: "Currency" },
  { field: "phone", name: "Phone", default_visible: false },
  { field: "tax_id", name: "Tax ID", default_visible: false },
  {
    field: "created_at",
    name: "Created",
    data_type: "date",
    category: "timestamp",
    sortable: true,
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
