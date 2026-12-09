// Builds the operation index search_api reads (ADR 0020).
//   node scripts/build-operations.mjs waylo   from docs/specs/openapi/dist (run by `pnpm specs:generate`)
//   node scripts/build-operations.mjs core   from apps/docs/.medusa (run `pnpm --filter @waylo-commerce/docs specs` first)
import { readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..")
const out = join(root, "plugins/mcp/src/mcp/operations")
const METHODS = ["get", "post", "delete"]

const sources = {
  waylo: {
    files: { admin: "docs/specs/openapi/dist/admin.json", store: "docs/specs/openapi/dist/store.json" },
    output: "waylo.json",
  },
  core: {
    files: { admin: "apps/docs/.medusa/admin.json", store: "apps/docs/.medusa/store.json" },
    output: "core.json",
  },
}

const which = process.argv[2]
const source = sources[which]
if (!source) {
  console.error("Usage: build-operations.mjs waylo|core")
  process.exit(1)
}

function resolve(spec, node, seen = new Set()) {
  if (!node || typeof node !== "object" || !node.$ref) {
    return node
  }
  if (seen.has(node.$ref)) {
    return {}
  }
  seen.add(node.$ref)
  const target = node.$ref
    .replace(/^#\//, "")
    .split("/")
    .reduce((value, key) => value?.[key.replace(/~1/g, "/").replace(/~0/g, "~")], spec)
  return resolve(spec, target, seen)
}

function bodyFields(spec, schema, seen = new Set()) {
  const resolved = resolve(spec, schema)
  if (!resolved || typeof resolved !== "object") {
    return []
  }
  const parts = [...(resolved.allOf ?? []), ...(resolved.anyOf ?? []).slice(0, 1), ...(resolved.oneOf ?? []).slice(0, 1)]
  const nested = parts.flatMap((part) => bodyFields(spec, part, seen))
  const required = new Set(resolved.required ?? [])
  const own = Object.keys(resolved.properties ?? {}).map((name) => (required.has(name) ? `${name}*` : name))
  return [...new Set([...nested, ...own])]
}

function firstParagraph(text) {
  if (!text) {
    return undefined
  }
  const paragraph = text.trim().split(/\n\s*\n/)[0].replace(/\s+/g, " ")
  return paragraph.length > 300 ? `${paragraph.slice(0, 297)}...` : paragraph
}

const operations = []
for (const [api, file] of Object.entries(source.files)) {
  const spec = JSON.parse(readFileSync(join(root, file), "utf8"))
  for (const [path, item] of Object.entries(spec.paths ?? {})) {
    // The call tools only reach /admin and /store, so /auth and /hooks routes are left out.
    if (!path.startsWith(`/${api}/`)) {
      continue
    }
    const shared = item.parameters ?? []
    for (const method of METHODS) {
      const operation = item[method]
      if (!operation) {
        continue
      }
      const parameters = [...shared, ...(operation.parameters ?? [])].map((parameter) => resolve(spec, parameter))
      const names = (location) => [...new Set(parameters.filter((p) => p?.in === location).map((p) => p.name))]
      const body = resolve(spec, operation.requestBody)?.content?.["application/json"]?.schema
      const description = firstParagraph(operation.description)
      operations.push({
        api,
        source: which,
        method: method.toUpperCase(),
        path,
        operation_id: operation.operationId ?? `${method}${path}`,
        summary: operation.summary ?? "",
        ...(description && description !== operation.summary ? { description } : {}),
        tags: operation.tags ?? [],
        path_params: names("path"),
        query_params: names("query"),
        body_fields: body ? bodyFields(spec, body) : [],
      })
    }
  }
}

operations.sort((a, b) =>
  `${a.api} ${a.path} ${a.method}`.localeCompare(`${b.api} ${b.path} ${b.method}`)
)
writeFileSync(
  join(out, source.output),
  `[\n${operations.map((operation) => JSON.stringify(operation)).join(",\n")}\n]\n`
)
console.log(`${source.output}: ${operations.length} operations`)
