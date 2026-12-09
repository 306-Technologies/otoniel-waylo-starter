import type { HttpTypes } from "@medusajs/framework/types"

type ColumnInput = Pick<HttpTypes.AdminColumn, "field" | "name"> &
  Partial<
    Pick<
      HttpTypes.AdminColumn,
      "data_type" | "category" | "sortable" | "hideable" | "default_visible"
    >
  >

// Array order is the default column order. Copied from the company plugin:
// server code is CommonJS and can't import `@waylo-commerce/utils`.
export const defineColumns = (inputs: ColumnInput[]): HttpTypes.AdminColumn[] =>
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
