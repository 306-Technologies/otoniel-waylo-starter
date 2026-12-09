const assert = require("node:assert/strict")
const { test } = require("node:test")
const { withWayloCommerce } = require("../dist")

const prebundled = [
  "@waylo-commerce/admin-ui",
  "react-hook-form",
  "@hookform/resolvers/standard-schema",
  "zod",
]

test("returns only Vite overrides so Medusa does not register its plugins twice", () => {
  const base = {
    plugins: [{ name: "vite:react-refresh" }],
    optimizeDeps: { include: ["react"], exclude: ["virtual:medusa"] },
  }
  const overrides = withWayloCommerce().admin.vite(base)

  assert.equal(overrides.plugins, undefined)
  assert.deepEqual(overrides.optimizeDeps, { include: prebundled })
  assert.deepEqual(base.optimizeDeps.include, ["react"])
})

test("preserves custom Vite overrides and passes through Medusa's base config", () => {
  const base = { plugins: [{ name: "vite:react-refresh" }] }
  const customPlugin = { name: "custom-plugin" }
  const overrides = withWayloCommerce({
    admin: {
      vite: (config) => {
        assert.equal(config, base)
        return {
          plugins: [customPlugin],
          optimizeDeps: { include: ["custom-dep"], exclude: ["excluded-dep"] },
          server: { port: 1234 },
        }
      },
    },
  }).admin.vite(base)

  assert.deepEqual(overrides.plugins, [customPlugin])
  assert.deepEqual(overrides.optimizeDeps, {
    include: ["custom-dep", ...prebundled],
    exclude: ["excluded-dep"],
  })
  assert.deepEqual(overrides.server, { port: 1234 })
})
