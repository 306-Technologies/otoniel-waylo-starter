import type { HttpTypes } from "@medusajs/framework/types"

type ColumnInput = Pick<HttpTypes.AdminColumn, "field" | "name"> &
  Partial<Pick<HttpTypes.AdminColumn, "data_type" | "category" | "sortable" | "hideable" | "default_visible">>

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

// Fields match the column ids in src/admin/features/product-attributes/tables/
// attribute-columns.tsx. Sortable ones must be in `productAttributeFields`.
export const adminProductAttributeColumns = defineColumns([
  { field: "label", name: "Label", sortable: true, hideable: false },
  { field: "handle", name: "Handle", sortable: true },
  { field: "type", name: "Type", data_type: "enum", sortable: true },
  { field: "options", name: "Options", data_type: "number" },
  { field: "is_filterable", name: "Filterable", data_type: "boolean", sortable: true },
  { field: "is_visible", name: "Visible", data_type: "boolean", sortable: true },
  { field: "rank", name: "Rank", data_type: "number", sortable: true, default_visible: false },
  {
    field: "updated_at",
    name: "Updated",
    data_type: "date",
    category: "timestamp",
    sortable: true,
    default_visible: false,
  },
])
