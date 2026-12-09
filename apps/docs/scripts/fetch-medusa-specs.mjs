import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"
import { parse } from "yaml"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const out = resolve(root, ".medusa")
const lockPath = resolve(root, "medusa-specs.lock.json")
const update = process.argv.includes("--update")
const names = ["store", "admin"]
const methods = ["get", "put", "post", "delete", "options", "head", "patch", "trace"]

const api = JSON.parse(
  await readFile(resolve(root, "../api/package.json"), "utf8"),
)
const version = api.dependencies["@medusajs/medusa"]
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error(`@medusajs/medusa must be an exact version, got ${version}`)
}

const lock = JSON.parse(await readFile(lockPath, "utf8"))
if (!update && lock.version !== version) {
  throw new Error(
    `The backend runs Medusa ${version} but medusa-specs.lock.json pins ${lock.version}. ` +
      "Run `node scripts/fetch-medusa-specs.mjs --update` in apps/docs and commit the new lock.",
  )
}

const servers = [
  {
    url: "{baseUrl}",
    description: "Your Waylo Commerce backend. Each tenant runs on its own host.",
    variables: {
      baseUrl: {
        default: "http://localhost:9000",
        description: "Backend URL. Local development runs on http://localhost:9000.",
      },
    },
  },
]

const stamp = resolve(out, "stamp")
const stampValue = createHash("sha256")
  .update(JSON.stringify(lock))
  .update(await readFile(fileURLToPath(import.meta.url)))
  .digest("hex")
if (
  !update &&
  existsSync(stamp) &&
  names.every((name) => existsSync(resolve(out, `${name}.json`))) &&
  (await readFile(stamp, "utf8")) === stampValue
) {
  process.exit(0)
}

const isPluginOnly = (text) =>
  typeof text === "string" && text.includes("[Loyalty Plugin]")

// Routes a Waylo Commerce backend doesn't serve: Medusa's Loyalty plugin and feature-flagged ones.
function prune(spec) {
  const pluginTags = new Set(
    (spec.tags ?? [])
      .filter((tag) => isPluginOnly(tag.description))
      .map((tag) => tag.name),
  )
  const usedTags = new Set()

  for (const [path, item] of Object.entries(spec.paths)) {
    delete item.servers
    for (const method of methods) {
      const op = item[method]
      if (!op) continue
      delete op.servers
      const unavailable =
        op["x-featureFlag"] ||
        op.tags?.some((tag) => pluginTags.has(tag)) ||
        isPluginOnly(op.description) ||
        op["x-badges"]?.some((badge) => isPluginOnly(badge.description))
      if (unavailable) {
        delete item[method]
        continue
      }
      for (const tag of op.tags ?? []) usedTags.add(tag)
    }
    if (!methods.some((method) => item[method])) delete spec.paths[path]
  }

  spec.tags = (spec.tags ?? []).filter((tag) => usedTags.has(tag.name))
  spec.servers = servers

  const schemes = Object.values(spec.components?.securitySchemes ?? {})
  if (schemes.some((scheme) => ["oauth2", "openIdConnect"].includes(scheme.type))) {
    throw new Error("The Medusa spec declares OAuth flows the playground would follow")
  }
  return spec
}

await mkdir(out, { recursive: true })
const hashes = {}

for (const name of names) {
  const url = `https://raw.githubusercontent.com/medusajs/medusa/v${version}/www/apps/api-reference/specs/${name}/openapi.full.yaml`
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) })
  if (!res.ok) throw new Error(`${url} returned HTTP ${res.status}`)
  const text = await res.text()

  hashes[name] = createHash("sha256").update(text).digest("hex")
  if (!update && hashes[name] !== lock.sha256[name]) {
    throw new Error(`The Medusa ${name} spec doesn't match medusa-specs.lock.json`)
  }

  const spec = prune(parse(text, { maxAliasCount: 10_000 }))
  await writeFile(resolve(out, `${name}.json`), JSON.stringify(spec))
}

if (update) {
  await writeFile(
    lockPath,
    `${JSON.stringify({ version, sha256: hashes }, null, 2)}\n`,
  )
} else {
  await writeFile(stamp, stampValue)
}
