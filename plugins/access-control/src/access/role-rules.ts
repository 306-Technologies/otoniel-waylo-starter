export type RoleAssignment = { user_id: string; role_id: string }

// How many existing users would hold a Super Admin role if `user_id` held
// exactly `next_role_ids`. Rows for deleted users don't count.
export function superAdminsAfterChange({
  assignments,
  super_admin_role_ids,
  existing_user_ids,
  user_id,
  next_role_ids,
}: {
  assignments: RoleAssignment[]
  super_admin_role_ids: string[]
  existing_user_ids: string[]
  user_id: string
  next_role_ids: string[]
}): number {
  const holders = new Set(
    assignments
      .filter(
        (row) =>
          row.user_id !== user_id &&
          super_admin_role_ids.includes(row.role_id) &&
          existing_user_ids.includes(row.user_id)
      )
      .map((row) => row.user_id)
  )
  if (next_role_ids.some((id) => super_admin_role_ids.includes(id))) {
    holders.add(user_id)
  }
  return holders.size
}
