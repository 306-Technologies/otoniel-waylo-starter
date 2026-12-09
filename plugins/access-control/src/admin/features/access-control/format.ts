import type { AccessUser } from "./types"

export const displayName = (user: AccessUser): string =>
  [user.first_name, user.last_name].filter(Boolean).join(" ") || user.email

export const usersLabel = (count: number): string =>
  `${count} ${count === 1 ? "user has" : "users have"}`
