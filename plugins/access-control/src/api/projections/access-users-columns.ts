import { defineColumns } from "./define-columns"

// Columns of the users table on Settings → Roles & Permissions. Fields match
// the column ids in src/admin/features/access-control/tables/users-columns.tsx.
// Sortable ones must be in `accessUserFields`, which the list route allows in
// `?order=`.
export const adminAccessUserColumns = defineColumns([
  { field: "email", name: "User", sortable: true, hideable: false },
  { field: "role_ids", name: "Roles" },
  {
    field: "first_name",
    name: "First name",
    sortable: true,
    default_visible: false,
  },
  {
    field: "last_name",
    name: "Last name",
    sortable: true,
    default_visible: false,
  },
])
