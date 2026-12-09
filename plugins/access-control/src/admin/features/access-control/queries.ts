import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { accessControlApi } from "./api"
import { accessControlKeys } from "./query-keys"
import type { ListQuery } from "./types"

export const ALL_ROLES: ListQuery = { limit: 100, offset: 0 }

export function useAccessAreas() {
  return useQuery({
    queryKey: accessControlKeys.areas(),
    queryFn: () => accessControlApi.areas(),
    staleTime: Infinity,
  })
}

export function useAccessRoles(query: ListQuery = ALL_ROLES) {
  return useQuery({
    queryKey: accessControlKeys.roleList(query),
    queryFn: () => accessControlApi.listRoles(query),
    placeholderData: keepPreviousData,
  })
}

export function useAccessRole(id: string) {
  return useQuery({
    queryKey: accessControlKeys.role(id),
    queryFn: () => accessControlApi.retrieveRole(id),
  })
}

export function useAccessUsers(query: ListQuery) {
  return useQuery({
    queryKey: accessControlKeys.userList(query),
    queryFn: () => accessControlApi.listUsers(query),
    placeholderData: keepPreviousData,
  })
}

export function useAccessUser(id: string) {
  return useQuery({
    queryKey: accessControlKeys.user(id),
    queryFn: () => accessControlApi.retrieveUser(id),
  })
}
