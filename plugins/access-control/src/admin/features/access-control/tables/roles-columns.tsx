import { Badge, createDataTableColumnHelper, Text } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { summarizeAccess } from "../levels"
import type { AccessRole } from "../types"

const column = createDataTableColumnHelper<AccessRole>()

// Ids match `adminAccessRoleColumns` in src/api/projections/access-roles-columns.ts,
// so saved views can show, hide and reorder them.
export const createRoleColumns = () => [
  column.accessor("name", {
    header: "Role",
    enableSorting: true,
    sortLabel: "Role",
    cell: ({ row }) => (
      <div className="flex items-center gap-x-2">
        <Text size="small" weight="plus">
          {row.original.name}
        </Text>
        {row.original.is_system && (
          <Badge size="2xsmall" color="grey">
            Built-in
          </Badge>
        )}
      </div>
    ),
  }),
  column.accessor("description", {
    header: "Description",
    enableSorting: true,
    sortLabel: "Description",
    cell: ({ getValue }) => (
      <span className="text-ui-fg-subtle">{getValue() || "-"}</span>
    ),
  }),
  column.accessor("permissions", {
    header: "Access",
    cell: ({ row }) =>
      row.original.is_super_admin ? (
        <Badge size="2xsmall" color="purple">
          Everything
        </Badge>
      ) : (
        summarizeAccess(row.original.permissions)
      ),
  }),
  column.accessor("user_count", { header: "Users" }),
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
