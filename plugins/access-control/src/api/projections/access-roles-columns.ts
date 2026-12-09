import { defineColumns } from "./define-columns"

// Columns of the roles table. Fields match the column ids in
// src/admin/features/access-control/tables/roles-columns.tsx. Sortable ones
// must be in `accessRoleFields`.
export const adminAccessRoleColumns = defineColumns([
  { field: "name", name: "Role", sortable: true, hideable: false },
  { field: "description", name: "Description", sortable: true },
  { field: "permissions", name: "Access" },
  { field: "user_count", name: "Users", data_type: "number" },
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
    default_visible: false,
  },
])
