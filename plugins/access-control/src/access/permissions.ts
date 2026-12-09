import { ACCESS_AREAS } from "./areas"
import type {
  AccessAction,
  AccessArea,
  AccessLevel,
  AccessPermission,
} from "./types"

const READ_METHODS = ["GET", "HEAD", "OPTIONS"]

export const permissionKey = (area: string, action: AccessAction): string =>
  `${area}:${action}`

export const actionForMethod = (method: string): AccessAction => {
  const upper = method.toUpperCase()
  if (READ_METHODS.includes(upper)) {
    return "view"
  }
  return upper === "DELETE" ? "delete" : "edit"
}

const areaActions = (area: AccessArea): AccessAction[] =>
  area.actions ??
  (area.routes.length && !area.super_admin_writes
    ? ["view", "edit", "delete"]
    : ["view"])

const areaPermissions = (area: AccessArea): AccessPermission[] => {
  const actions = areaActions(area)

  return actions.map((action) => ({
    key: permissionKey(area.key, action),
    area: area.key,
    action,
    label: `${action[0].toUpperCase()}${action.slice(1)} ${area.label.toLowerCase()}`,
  }))
}

export const ACCESS_PERMISSIONS: AccessPermission[] =
  ACCESS_AREAS.flatMap(areaPermissions)

export const ACCESS_PERMISSION_KEYS = ACCESS_PERMISSIONS.map(
  (permission) => permission.key
)

const LEVEL_ACTIONS: Record<AccessLevel, AccessAction[]> = {
  none: [],
  view: ["view"],
  edit: ["view", "edit"],
  full: ["view", "edit", "delete"],
}

export const areaLevels = (area: AccessArea): AccessLevel[] => {
  const actions = areaActions(area)
  return (["none", "view", "edit", "full"] as const).filter((level) =>
    LEVEL_ACTIONS[level].every((action) => actions.includes(action))
  )
}

export const permissionsForLevel = (
  areaKey: string,
  level: AccessLevel
): string[] =>
  LEVEL_ACTIONS[level]
    .map((action) => permissionKey(areaKey, action))
    .filter((key) => ACCESS_PERMISSION_KEYS.includes(key))

export const levelForArea = (
  areaKey: string,
  granted: string[]
): AccessLevel => {
  const has = (action: AccessAction) =>
    granted.includes(permissionKey(areaKey, action))
  if (has("delete")) {
    return "full"
  }
  if (has("edit")) {
    return "edit"
  }
  return has("view") ? "view" : "none"
}

export const permissionsForLevels = (
  levels: Record<string, AccessLevel>
): string[] =>
  Object.entries(levels).flatMap(([areaKey, level]) =>
    permissionsForLevel(areaKey, level)
  )

// A role made through the API can hold partial keys (`edit` without `view`),
// which no level describes. Areas whose level didn't change keep their keys,
// so saving a role never widens it.
export const nextRolePermissions = (
  current: string[],
  levels: Record<string, AccessLevel>
): string[] =>
  ACCESS_AREAS.flatMap((area) => {
    const level = levels[area.key] ?? "none"
    return level === levelForArea(area.key, current)
      ? current.filter((key) => key.startsWith(`${area.key}:`))
      : permissionsForLevel(area.key, level)
  })

export const unknownPermissionKeys = (keys: string[]): string[] =>
  [...new Set(keys)].filter((key) => !ACCESS_PERMISSION_KEYS.includes(key))

const isSettings = (area: AccessArea) => area.group.endsWith("settings")

const permissionsForAreas = (
  level: (area: AccessArea) => AccessLevel
): string[] =>
  ACCESS_AREAS.flatMap((area) => permissionsForLevel(area.key, level(area)))

export const SUPER_ADMIN_ROLE = "Super Admin"
export const FALLBACK_ROLE = "Viewer"

export type DefaultRole = {
  name: string
  description: string
  is_super_admin: boolean
  permissions: string[]
}

// Seeded once as system roles. A user with no role gets `FALLBACK_ROLE`.
export const DEFAULT_ROLES: DefaultRole[] = [
  {
    name: SUPER_ADMIN_ROLE,
    description: "Can do everything, including settings and managing roles",
    is_super_admin: true,
    permissions: [],
  },
  {
    name: "Manager",
    description: "Can do everything except settings and managing roles",
    is_super_admin: false,
    permissions: permissionsForAreas((area) =>
      isSettings(area) ? "none" : "full"
    ),
  },
  {
    name: FALLBACK_ROLE,
    description: "Can view everything except settings, and change nothing",
    is_super_admin: false,
    permissions: permissionsForAreas((area) =>
      isSettings(area) ? "none" : "view"
    ),
  },
]
