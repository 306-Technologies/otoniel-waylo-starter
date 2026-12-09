import { resolve } from "node:path"
import { createOpenAPI } from "fumadocs-openapi/server"

// Bundled by `pnpm specs:bundle` (run by this app's `specs` script) from the
// contract in docs/specs/openapi. Never edit the bundles; edit the YAML.
const bundle = (name: string) =>
  resolve(process.cwd(), "../../docs/specs/openapi/dist", `${name}.json`)

// Medusa's specs for the core routes, fetched by `scripts/fetch-medusa-specs.mjs`.
const medusa = (name: string) => resolve(process.cwd(), ".medusa", `${name}.json`)

// Pages leave the spec out of their props and fetch it once from /openapi/<id>:
// embedding it made every endpoint page several megabytes.
const api = (id: string, path: string) =>
  createOpenAPI({ input: { [id]: path }, includeDocument: false })

// One instance per API: the specs share tag names, so they need separate
// folders in the sidebar.
export const storeApi = api("store", bundle("store"))
export const adminApi = api("admin", bundle("admin"))
export const coreStoreApi = api("core-store", medusa("store"))
export const coreAdminApi = api("core-admin", medusa("admin"))

export const apis = {
  store: storeApi,
  admin: adminApi,
  "core-store": coreStoreApi,
  "core-admin": coreAdminApi,
}
