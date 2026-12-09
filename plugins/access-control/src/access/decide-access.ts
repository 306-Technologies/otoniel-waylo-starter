import {
  ACCESS_AREAS,
  ACCESS_CONTROL_PAGE,
  OPEN_PAGES,
  OPEN_ROUTES,
  SUPER_ADMIN_ROUTES,
} from "./areas"
import { actionForMethod, permissionKey } from "./permissions"
import type { AccessArea, AccessDecision } from "./types"

type AccessGrant = { is_super_admin: boolean; granted: string[] }

const escapeRegex = (value: string) =>
  value.replace(/[.+?^${}()|[\]\\]/g, "\\$&")

export function patternToRegex(pattern: string): RegExp {
  const trailingSegment = pattern.endsWith("/*")
  const body = trailingSegment ? pattern.slice(0, -2) : pattern
  const source = escapeRegex(body)
    .replace(/:[A-Za-z_]+/g, "[^/]+")
    .replace(/\*/g, ".*")
  return new RegExp(`^${source}${trailingSegment ? "(?:/.*)?" : ""}$`)
}

const specificity = (pattern: string): number =>
  pattern.replace(/:[A-Za-z_]+/g, "").replace(/\*/g, "").length * 10 -
  (pattern.match(/\*/g)?.length ?? 0)

// Express routes on the parsed pathname, case-insensitively and ignoring a
// trailing slash. The guard must see what Express sees: an absolute-form
// target (`POST http://host/admin/...`) or `/ADMIN/Api-Keys/` must not slip
// past the patterns.
export const normalizePath = (path: string): string => {
  let pathname: string
  try {
    pathname = new URL(path, "http://localhost").pathname
  } catch {
    pathname = path.split(/[?#]/)[0]
  }
  const collapsed = pathname.toLowerCase().replace(/\/{2,}/g, "/")
  return collapsed.length > 1 && collapsed.endsWith("/")
    ? collapsed.slice(0, -1)
    : collapsed
}

const matchesAny = (path: string, patterns: string[]) =>
  patterns.some((pattern) => patternToRegex(pattern).test(path))

const mostSpecificArea = (
  path: string,
  patternsOf: (area: AccessArea) => string[]
): AccessArea | null => {
  let best: { area: AccessArea; score: number } | null = null
  for (const area of ACCESS_AREAS) {
    for (const pattern of patternsOf(area)) {
      const score = specificity(pattern)
      if (patternToRegex(pattern).test(path) && (!best || score > best.score)) {
        best = { area, score }
      }
    }
  }
  return best?.area ?? null
}

export const areaForRoute = (path: string): AccessArea | null =>
  mostSpecificArea(normalizePath(path), (area) => area.routes)

export const areaForPage = (page: string): AccessArea | null =>
  mostSpecificArea(normalizePath(page), (area) => area.pages)

const isAdminPath = (path: string) =>
  path === "/admin" || path.startsWith("/admin/")

// True for routes no role can grant, whoever calls them.
export function isSuperAdminOnly(path: string, method: string): boolean {
  const normalized = normalizePath(path)
  if (matchesAny(normalized, OPEN_ROUTES)) {
    return false
  }
  if (matchesAny(normalized, SUPER_ADMIN_ROUTES)) {
    return true
  }
  const area = areaForRoute(normalized)
  return !!area?.super_admin_writes && actionForMethod(method) !== "view"
}

// Secret API keys aren't limited by roles, but they can't reach what only a
// Super Admin may do, or a key would be a way to become one.
export function decideApiKeyAccess(path: string, method: string): AccessDecision {
  return isSuperAdminOnly(path, method)
    ? { allowed: false, reason: "super_admin_only" }
    : { allowed: true }
}

const isOwnProfileUpdate = (path: string, method: string, actorId: string) =>
  method.toUpperCase() === "POST" &&
  path === `/admin/users/${actorId.toLowerCase()}`

export function decideRouteAccess({
  access,
  path,
  method,
  actorId,
}: {
  access: AccessGrant
  path: string
  method: string
  actorId: string
}): AccessDecision {
  const normalized = normalizePath(path)

  if (access.is_super_admin) {
    return { allowed: true }
  }

  if (
    matchesAny(normalized, OPEN_ROUTES) ||
    isOwnProfileUpdate(normalized, method, actorId)
  ) {
    return { allowed: true }
  }

  if (isSuperAdminOnly(normalized, method)) {
    return { allowed: false, reason: "super_admin_only" }
  }

  const area = isAdminPath(normalized) ? areaForRoute(normalized) : null
  if (!area) {
    return { allowed: false, reason: "super_admin_only" }
  }

  const action = actionForMethod(method)
  if (action === "view" && !area.restrict_reads) {
    return { allowed: true }
  }

  const permission = permissionKey(area.key, action)
  return access.granted.includes(permission)
    ? { allowed: true }
    : { allowed: false, reason: "missing_permission", permission }
}

export function canViewPage(access: AccessGrant, page: string): boolean {
  const normalized = normalizePath(page)
  if (matchesAny(normalized, OPEN_PAGES)) {
    return true
  }
  if (access.is_super_admin) {
    return true
  }
  if (matchesAny(normalized, [`${ACCESS_CONTROL_PAGE}*`])) {
    return false
  }

  const area = areaForPage(normalized)
  return !area || access.granted.includes(permissionKey(area.key, "view"))
}
