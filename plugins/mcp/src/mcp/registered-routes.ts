import type { HttpMethod, Operation } from "./types"

// Express apps and routers are functions with properties.
const isRecord = (value: unknown): value is Record<string, unknown> =>
  (typeof value === "object" || typeof value === "function") && value !== null

const routeKey = (method: string, path: string) =>
  `${method.toUpperCase()} ${path.toLowerCase().replace(/:[^/]+/g, ":param").replace(/\{[^}]+\}/g, ":param")}`

// Express 4 keeps the router at `_router` (its `router` getter throws);
// Express 5 at `router`.
function routerOf(app: unknown): unknown {
  if (!isRecord(app)) {
    return undefined
  }
  if (app._router) {
    return app._router
  }
  try {
    return app.router
  } catch {
    return undefined
  }
}

// The method and path of every route Express holds, read from its router
// stack. Medusa registers each route file with `app[method](path)`.
export function registeredRouteKeys(app: unknown): Set<string> {
  const keys = new Set<string>()
  const router = routerOf(app)
  const stack = isRecord(router) && Array.isArray(router.stack) ? router.stack : []

  for (const layer of stack) {
    const route = isRecord(layer) ? layer.route : undefined
    if (!isRecord(route) || typeof route.path !== "string" || !isRecord(route.methods)) {
      continue
    }
    for (const [method, enabled] of Object.entries(route.methods)) {
      if (enabled === true) {
        keys.add(routeKey(method, route.path))
      }
    }
  }

  return keys
}

// A route that is specified but not built yet answers 404, so it is left out
// of search. With no routes found at all, nothing is left out.
export function isRegistered(
  keys: Set<string>,
  operation: { method: HttpMethod; path: Operation["path"] }
): boolean {
  return keys.size === 0 || keys.has(routeKey(operation.method, operation.path))
}
