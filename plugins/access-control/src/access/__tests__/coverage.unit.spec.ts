import { readdirSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { areaForPage, areaForRoute } from "../decide-access"

const PLUGINS_DIR = join(__dirname, "../../../..")

const filesNamed = (dir: string, name: string): string[] => {
  try {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) {
        return filesNamed(path, name)
      }
      return entry.name === name ? [path] : []
    })
  } catch {
    return []
  }
}

const urlFor = (base: string, file: string) =>
  relative(base, file)
    .split(sep)
    .slice(0, -1)
    .map((segment) => segment.replace(/^@/, "").replace(/^\[.+\]$/, "x"))
    .join("/")

const plugins = readdirSync(PLUGINS_DIR).filter(
  (name) => name !== "access-control"
)

const adminRoutes = plugins.flatMap((plugin) => {
  const base = join(PLUGINS_DIR, plugin, "src/api")
  return filesNamed(join(base, "admin"), "route.ts").map((file) => ({
    plugin,
    path: `/${urlFor(base, file)}`,
  }))
})

const adminPages = plugins.flatMap((plugin) => {
  const base = join(PLUGINS_DIR, plugin, "src/admin/routes")
  return filesNamed(base, "page.tsx").map((file) => ({
    plugin,
    path: `/${urlFor(base, file)}`,
  }))
})

// Every admin route and page a Waylo Commerce plugin adds must belong to a
// named area, not the `other` catch-all, so roles can grant it on its own.
// Add the area to src/access/areas.ts.
describe("access area coverage", () => {
  it("finds the plugins' admin routes and pages", () => {
    expect(adminRoutes.length).toBeGreaterThan(0)
    expect(adminPages.length).toBeGreaterThan(0)
  })

  it.each(adminRoutes)("route $path ($plugin) has an area", ({ path }) => {
    expect(areaForRoute(path)?.key).not.toBe("other")
  })

  it.each(adminPages)("page $path ($plugin) has an area", ({ path }) => {
    expect(areaForPage(path)?.key).not.toBe("other")
  })
})
