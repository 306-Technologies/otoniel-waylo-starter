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

// Columns of the admin automations table. Fields match the column ids in
// src/admin/features/automations/tables/automation-columns.tsx. Sortable ones
// must be in `automationFields`, which the list route allows in `?order=`.
export const adminAutomationColumns = defineColumns([
  { field: "name", name: "Name", sortable: true, hideable: false },
  { field: "description", name: "Description", default_visible: false },
  { field: "event", name: "Event" },
  { field: "actions", name: "Actions" },
  {
    field: "is_active",
    name: "Status",
    data_type: "boolean",
    category: "status",
    sortable: true,
  },
  {
    field: "created_at",
    name: "Created",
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
  },
])

// Columns of an automation's deliveries table. Fields match the column ids in
// src/admin/features/automations/tables/delivery-columns.tsx. None are
// sortable: the deliveries route always lists newest first.
export const adminAutomationDeliveryColumns = defineColumns([
  {
    field: "status",
    name: "Status",
    data_type: "enum",
    category: "status",
    hideable: false,
  },
  { field: "event_name", name: "Event" },
  { field: "action_type", name: "Action", data_type: "enum" },
  { field: "attempts", name: "Attempts", data_type: "number" },
  { field: "response_status", name: "Result", data_type: "number" },
  {
    field: "created_at",
    name: "When",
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
    name: "Next attempt",
    data_type: "date",
    category: "timestamp",
    default_visible: false,
  },
  {
    field: "is_test",
    name: "Test",
    data_type: "boolean",
    default_visible: false,
  },
])
