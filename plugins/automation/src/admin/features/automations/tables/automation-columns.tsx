import { Badge, createDataTableColumnHelper, Text } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { actionSummary } from "../labels"
import type { Automation } from "../types"

export type AutomationRow = Automation & { event_label: string }

const column = createDataTableColumnHelper<AutomationRow>()

// Ids match `adminAutomationColumns` in src/api/projections/automation-columns.ts,
// so saved views can show, hide and reorder them.
export const createAutomationColumns = () => [
  column.accessor("name", {
    header: "Name",
    enableSorting: true,
    sortLabel: "Name",
    cell: ({ getValue }) => (
      <Text size="small" weight="plus">
        {getValue()}
      </Text>
    ),
  }),
  column.accessor("description", {
    header: "Description",
    cell: ({ getValue }) => getValue() ?? "-",
  }),
  column.accessor("event", {
    header: "Event",
    cell: ({ row }) => row.original.event_label,
  }),
  column.accessor("actions", {
    header: "Actions",
    cell: ({ getValue }) =>
      actionSummary(getValue().map((action) => action.type)),
  }),
  column.accessor("is_active", {
    header: "Status",
    enableSorting: true,
    sortLabel: "Status",
    cell: ({ row }) => (
      <Badge size="2xsmall" color={row.original.is_active ? "green" : row.original.paused_at ? "orange" : "grey"}>
        {row.original.is_active ? "Active" : row.original.paused_at ? "Paused automatically" : "Paused"}
      </Badge>
    ),
  }),
  column.accessor("created_at", {
    header: "Created",
    enableSorting: true,
    sortLabel: "Created",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
  column.accessor("updated_at", {
    header: "Updated",
    enableSorting: true,
    sortLabel: "Updated",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
]
