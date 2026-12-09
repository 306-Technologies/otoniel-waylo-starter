const assert = require("node:assert/strict")
const { test } = require("node:test")
const { withWayloCommerce, runtimeModules, searchModules, workerModeFrom } = require("../dist")

const projectConfig = { http: { storeCors: "", adminCors: "", authCors: "" } }

test("stays in-memory and shared when no Redis or worker mode is configured", () => {
  const config = withWayloCommerce({ projectConfig }, { env: {} })

  assert.deepEqual(
    config.modules.map((module) => module.resolve),
    ["@medusajs/medusa/payment", "@medusajs/medusa/tax"]
  )
  assert.equal(config.projectConfig.workerMode, "shared")
  assert.equal(config.admin.disable, false)
})

test("registers the Redis modules with tenant-prefixed queues and keys", () => {
  const modules = runtimeModules({ REDIS_URL: "redis://r:6379", TENANT_ID: "acme" })
  const byResolve = Object.fromEntries(modules.map((m) => [m.resolve, m.options]))

  assert.deepEqual(Object.keys(byResolve), [
    "@medusajs/medusa/event-bus-redis",
    "@medusajs/medusa/workflow-engine-redis",
    "@medusajs/medusa/locking",
    "@medusajs/medusa/caching",
  ])
  assert.equal(byResolve["@medusajs/medusa/event-bus-redis"].queueName, "acme-events")
  assert.equal(byResolve["@medusajs/medusa/event-bus-redis"].jobOptions.attempts, 3)
  assert.equal(byResolve["@medusajs/medusa/workflow-engine-redis"].redis.queueName, "acme-workflows")
  assert.equal(byResolve["@medusajs/medusa/workflow-engine-redis"].redis.jobQueueName, "acme-workflow-jobs")
  assert.equal(byResolve["@medusajs/medusa/locking"].providers[0].options.namespace, "acme:lock:")
  assert.equal(byResolve["@medusajs/medusa/caching"].providers[0].options.prefix, "acme:cache:")
})

test("keeps project modules after the runtime modules", () => {
  const custom = { resolve: "./src/modules/custom" }
  const config = withWayloCommerce({ projectConfig, modules: [custom] }, { env: { REDIS_URL: "redis://r" } })

  assert.equal(config.modules.length, 7)
  assert.equal(config.modules[4], custom)
  assert.equal(config.modules[5].resolve, "@medusajs/medusa/payment")
  assert.equal(config.modules[6].resolve, "@medusajs/medusa/tax")
})

test("a worker disables the admin and a server keeps it", () => {
  const env = { REDIS_URL: "redis://r", TENANT_ID: "acme" }
  const worker = withWayloCommerce({ projectConfig }, { env: { ...env, MEDUSA_WORKER_MODE: "worker" } })
  const server = withWayloCommerce({ projectConfig }, { env: { ...env, MEDUSA_WORKER_MODE: "server" } })

  assert.equal(worker.projectConfig.workerMode, "worker")
  assert.equal(worker.admin.disable, true)
  assert.equal(server.admin.disable, false)
})

test("refuses a split server and worker without Redis, and production without a tenant", () => {
  assert.throws(
    () => withWayloCommerce({ projectConfig }, { env: { MEDUSA_WORKER_MODE: "worker" } }),
    /REDIS_URL/
  )
  assert.throws(
    () => runtimeModules({ REDIS_URL: "redis://r", NODE_ENV: "production" }),
    /TENANT_ID must be set/
  )
})

test("rejects an unknown worker mode, a bad tenant id and bad event attempts", () => {
  assert.throws(() => workerModeFrom({ MEDUSA_WORKER_MODE: "both" }), /MEDUSA_WORKER_MODE/)
  assert.throws(() => runtimeModules({ REDIS_URL: "redis://r", TENANT_ID: "a:b" }), /TENANT_ID/)
  assert.throws(() => runtimeModules({ REDIS_URL: "redis://r", EVENTS_JOB_ATTEMPTS: "0" }), /EVENTS_JOB_ATTEMPTS/)
})

test("keeps Medusa's Postgres search when Typesense isn't configured", () => {
  assert.deepEqual(searchModules({}), [])
})

test("makes Typesense the default search provider with tenant-prefixed collections", () => {
  const [search] = searchModules({
    TYPESENSE_URL: "https://search.example.com/",
    TYPESENSE_API_KEY: "key",
    TENANT_ID: "acme",
  })
  const typesense = search.options.providers.find((provider) => provider.id === "typesense")

  assert.equal(search.resolve, "@medusajs/medusa/search")
  assert.equal(search.options.default_provider, "typesense")
  assert.equal(search.options.index_prefix, "waylo_commerce_acme")
  assert.deepEqual(typesense.options, {
    url: "https://search.example.com",
    api_key: "key",
    collection_prefix: "waylo_commerce_acme_",
  })
  assert.match(typesense.resolve, /plugins\/search\/\.medusa\/server\/src\/providers\/typesense$/)
  assert.ok(search.options.providers.some((provider) => provider.id === "postgres"))
})

test("refuses a Typesense config that is incomplete or sends the key in the clear", () => {
  const base = { TYPESENSE_URL: "https://search.example.com", TYPESENSE_API_KEY: "key" }

  assert.throws(() => searchModules({ TYPESENSE_URL: base.TYPESENSE_URL }), /TYPESENSE_API_KEY is not/)
  assert.throws(() => searchModules({ ...base, TYPESENSE_API_KEY: "a key" }), /printable ASCII/)
  assert.throws(() => searchModules({ ...base, TYPESENSE_URL: "https://search.example.com/x" }), /no path/)
  assert.throws(() => searchModules({ ...base, TYPESENSE_URL: "http://search.internal" }), /must use https/)
  assert.throws(() => searchModules({ ...base, TENANT_ID: "acme_eu" }), /may not contain _/)
  assert.throws(
    () => searchModules({ ...base, TYPESENSE_URL: "http://localhost:8108", NODE_ENV: "production", TENANT_ID: "a" }),
    /must use https/
  )
  assert.equal(searchModules({ ...base, TYPESENSE_URL: "http://localhost:8108" }).length, 1)
  assert.equal(
    searchModules({ ...base, TYPESENSE_URL: "http://search.internal", TYPESENSE_ALLOW_HTTP: "true" }).length,
    1
  )
})
