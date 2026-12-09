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

// Columns of the admin imports table. Fields match the column ids in
// src/admin/features/imports/tables/import-columns.tsx. None is
// sortable: the list route always returns the newest import first.
export const adminImportColumns = defineColumns([
  { field: "filename", name: "File", hideable: false },
  { field: "platform", name: "From", data_type: "enum" },
  { field: "status", name: "Status", data_type: "enum", category: "status" },
  {
    field: "counts",
    name: "Products",
    data_type: "object",
    category: "metric",
  },
  {
    field: "created_at",
    name: "Uploaded",
    data_type: "date",
    category: "timestamp",
  },
  { field: "currency_code", name: "Currency", default_visible: false },
  {
    field: "confirmed_at",
    name: "Started",
    data_type: "date",
    category: "timestamp",
    default_visible: false,
  },
  {
    field: "finished_at",
    name: "Finished",
    data_type: "date",
    category: "timestamp",
    default_visible: false,
  },
  { field: "last_error", name: "Last error", default_visible: false },
])

// Columns of an import's products table. Fields match the column ids in
// src/admin/features/imports/tables/product-columns.tsx. `plan` is the
// row's `action`: the admin DataTable reserves the column id "action". None is
// sortable: the list route returns products in file order.
export const adminImportProductColumns = defineColumns([
  { field: "rows", name: "Row", data_type: "number", hideable: false },
  { field: "title", name: "Product" },
  { field: "variant_count", name: "Variants", data_type: "number" },
  { field: "price", name: "Price", data_type: "currency" },
  { field: "plan", name: "Plan", data_type: "enum", category: "status" },
  { field: "outcome", name: "Result", data_type: "enum", category: "status" },
  { field: "notes", name: "Notes" },
  { field: "handle", name: "Handle", default_visible: false },
  {
    field: "image_count",
    name: "Images",
    data_type: "number",
    default_visible: false,
  },
])
