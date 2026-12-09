import { useMutation, useQueryClient } from "@tanstack/react-query"
import { refreshPageGuard } from "../../lib/page-guard"
import { accessControlApi } from "./api"
import { accessControlKeys } from "./query-keys"
import type { CreateAccessRoleBody, UpdateAccessRoleBody } from "./types"

// Roles carry user counts and users carry role ids, so any change refreshes
// both lists, and the page guard reloads the caller's own access.
function useInvalidateAccess() {
  const queryClient = useQueryClient()
  return () => {
    refreshPageGuard()
    return queryClient.invalidateQueries({ queryKey: accessControlKeys.all })
  }
}

export function useCreateAccessRole() {
  const invalidate = useInvalidateAccess()
  return useMutation({
    mutationFn: (body: CreateAccessRoleBody) => accessControlApi.createRole(body),
    onSuccess: invalidate,
  })
}

export function useUpdateAccessRole(id: string) {
  const invalidate = useInvalidateAccess()
  return useMutation({
    mutationFn: (body: UpdateAccessRoleBody) => accessControlApi.updateRole(id, body),
    onSuccess: invalidate,
  })
}

export function useDeleteAccessRole() {
  const invalidate = useInvalidateAccess()
  return useMutation({
    mutationFn: (id: string) => accessControlApi.deleteRole(id),
    onSuccess: invalidate,
  })
}

export function useSetUserAccessRoles(userId: string) {
  const invalidate = useInvalidateAccess()
  return useMutation({
    mutationFn: (roleIds: string[]) => accessControlApi.setUserRoles(userId, roleIds),
    onSuccess: invalidate,
  })
}
