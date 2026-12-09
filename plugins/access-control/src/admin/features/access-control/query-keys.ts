import type { ListQuery } from "./types"

export const accessControlKeys = {
  all: ["access-control"] as const,
  areas: () => [...accessControlKeys.all, "areas"] as const,
  roles: () => [...accessControlKeys.all, "roles"] as const,
  roleList: (query: ListQuery) => [...accessControlKeys.roles(), "list", query] as const,
  role: (id: string) => [...accessControlKeys.roles(), "detail", id] as const,
  users: () => [...accessControlKeys.all, "users"] as const,
  user: (id: string) => [...accessControlKeys.users(), "detail", id] as const,
  userList: (query: ListQuery) => [...accessControlKeys.users(), "list", query] as const,
}
