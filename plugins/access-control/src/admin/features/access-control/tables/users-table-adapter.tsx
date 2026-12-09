import { ActionMenu } from "@medusajs/dashboard/components"
import { PencilSquare } from "@medusajs/icons"
import { createDataTableColumnHelper } from "@medusajs/ui"
import {
  createTableAdapter,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
} from "@waylo-commerce/admin-ui"
import { useMemo } from "react"
import { useAccessRoles, useAccessUsers } from "../queries"
import { createUserColumns, type AccessUserRow } from "./users-columns"

/** Matches `src/api/admin/views/access-users/columns`. */
const USER_VIEW_ENTITY = "access-users"

const actionsColumn = createDataTableColumnHelper<AccessUserRow>().display({
  id: "actions",
  cell: ({ row }) => (
    <div
      className="flex justify-end"
      onClick={(event) => event.stopPropagation()}
    >
      <ActionMenu
        groups={[
          {
            actions: [
              {
                icon: <PencilSquare />,
                label: "Change roles",
                to: `users/${row.original.id}`,
              },
            ],
          },
        ]}
      />
    </div>
  ),
})

const useUserTableData = (
  _fields: string,
  query: ConfigurableTableQuery,
): ConfigurableTableData<AccessUserRow> => {
  const { data, isLoading, isError, error, refetch } = useAccessUsers({
    limit: query.limit,
    offset: query.offset,
    ...(query.order ? { order: query.order } : {}),
  })
  const { data: roles } = useAccessRoles()

  // Users carry role ids; the names come from the roles list.
  const rows = useMemo<AccessUserRow[] | undefined>(() => {
    const nameById = new Map(
      (roles?.access_roles ?? []).map((role) => [role.id, role.name]),
    )
    return data?.users.map((user) => ({
      ...user,
      role_names: user.role_ids.flatMap((id) => nameById.get(id) ?? []),
    }))
  }, [data, roles])

  return {
    data: rows,
    count: data?.count,
    isLoading,
    isError,
    error,
    refetch,
  }
}

// `GET /admin/access-control/users` takes no `q` and no filters.
export const usersTableAdapter = createTableAdapter<AccessUserRow>({
  entity: USER_VIEW_ENTITY,
  entityName: "Users",
  queryPrefix: "users",
  enableSearch: false,
  getColumns: () => createUserColumns(),
  extendColumns: (columns) => [...columns, actionsColumn],
  useData: useUserTableData,
  getRowHref: (user) => `users/${user.id}`,
  emptyState: {
    empty: {
      heading: "No users",
      description: "There are no users to display.",
    },
  },
})
