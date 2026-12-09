import { ACCESS_AREAS } from "../../../access/areas"
import { levelForArea } from "../../../access/permissions"
import type { AccessLevel } from "./types"

export const ACCESS_LEVEL_LABELS: Record<AccessLevel, string> = {
  none: "No access",
  view: "View",
  edit: "Edit",
  full: "Full access",
}

export const levelsFromPermissions = (
  permissions: string[]
): Record<string, AccessLevel> =>
  Object.fromEntries(
    ACCESS_AREAS.map((area) => [area.key, levelForArea(area.key, permissions)])
  )

export const summarizeAccess = (permissions: string[]): string => {
  const counts: Record<AccessLevel, number> = { none: 0, view: 0, edit: 0, full: 0 }
  for (const level of Object.values(levelsFromPermissions(permissions))) {
    counts[level] += 1
  }
  const parts = (["full", "edit", "view"] as const)
    .filter((level) => counts[level] > 0)
    .map((level) => `${counts[level]} ${ACCESS_LEVEL_LABELS[level].toLowerCase()}`)
  return parts.length ? parts.join(" · ") : "No access"
}
