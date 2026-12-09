import { createDataTableColumnHelper } from "@medusajs/ui"
import {
  createTableAdapter,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
} from "@waylo-commerce/admin-ui"
import { RoleActions } from "../components/role-actions"
import { useAccessRoles } from "../queries"
import type { AccessRole } from "../types"
import { createRoleColumns } from "./roles-columns"

/** Matches `src/api/admin/views/access-roles/columns`. */
const ROLE_VIEW_ENTITY = "access-roles"

const actionsColumn = createDataTableColumnHelper<AccessRole>().display({
  id: "actions",
  cell: ({ row }) => <RoleActions role={row.original} />,
})

const useRoleTableData = (
  _fields: string,
  query: ConfigurableTableQuery,
): ConfigurableTableData<AccessRole> => {
  const { data, isLoading, isError, error, refetch } = useAccessRoles({
    limit: query.limit,
    offset: query.offset,
    ...(query.order ? { order: query.order } : {}),
  })

  return {
    data: data?.access_roles,
    count: data?.count,
    isLoading,
    isError,
    error,
    refetch,
  }
}

// `GET /admin/access-control/roles` takes no `q` and no filters.
export const rolesTableAdapter = createTableAdapter<AccessRole>({
  entity: ROLE_VIEW_ENTITY,
  entityName: "Roles",
  queryPrefix: "roles",
  enableSearch: false,
  getColumns: () => createRoleColumns(),
  extendColumns: (columns) => [...columns, actionsColumn],
  useData: useRoleTableData,
  getRowHref: (role) => `${role.id}/edit`,
  emptyState: {
    empty: {
      heading: "No roles",
      description: "There are no roles to display.",
    },
  },
})
