import { Badge, createDataTableColumnHelper, Text } from "@medusajs/ui"
import { displayName } from "../format"
import type { AccessUser } from "../types"

export type AccessUserRow = AccessUser & { role_names: string[] }

const column = createDataTableColumnHelper<AccessUserRow>()

// Ids match `adminAccessUserColumns` in src/api/projections/access-users-columns.ts,
// so saved views can show, hide and reorder them.
export const createUserColumns = () => [
  column.accessor("email", {
    header: "User",
    enableSorting: true,
    sortLabel: "Email",
    cell: ({ row }) => (
      <div className="flex flex-col">
        <Text size="small" weight="plus">
          {displayName(row.original)}
        </Text>
        {displayName(row.original) !== row.original.email && (
          <Text size="xsmall" className="text-ui-fg-subtle">
            {row.original.email}
          </Text>
        )}
      </div>
    ),
  }),
  column.accessor("role_ids", {
    header: "Roles",
    cell: ({ row }) =>
      row.original.role_names.length ? (
        <div className="flex flex-wrap gap-1">
          {row.original.role_names.map((name) => (
            <Badge key={name} size="2xsmall">
              {name}
            </Badge>
          ))}
        </div>
      ) : (
        <span className="text-ui-fg-muted">No role (Viewer)</span>
      ),
  }),
  column.accessor("first_name", {
    header: "First name",
    enableSorting: true,
    sortLabel: "First name",
    cell: ({ getValue }) => getValue() ?? "-",
  }),
  column.accessor("last_name", {
    header: "Last name",
    enableSorting: true,
    sortLabel: "Last name",
    cell: ({ getValue }) => getValue() ?? "-",
  }),
]
