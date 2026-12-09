const assert = require("node:assert/strict")
const { test } = require("node:test")
const { withTaxProviders } = require("../dist")

const TAX = "@medusajs/medusa/tax"

test("registers the tax module with the rules provider and Query", () => {
  const [tax] = withTaxProviders([])

  assert.equal(tax.resolve, TAX)
  assert.deepEqual(tax.dependencies, ["query"])
  assert.deepEqual(
    tax.options.providers.map((provider) => provider.id),
    ["waylo"]
  )
  assert.match(tax.options.providers[0].resolve, /tax\/\.medusa\/server\/src\/providers\/rules$/)
})

test("doesn't register the rules provider twice", () => {
  const [tax] = withTaxProviders(withTaxProviders([]))

  assert.deepEqual(tax.dependencies, ["query"])
  assert.deepEqual(
    tax.options.providers.map((provider) => provider.id),
    ["waylo"]
  )
})

test("adds the rules provider and Query to a project's own tax module", () => {
  const avalara = { resolve: "@u11d/medusa-avalara", id: "avalara" }
  const other = { resolve: "@medusajs/medusa/file" }
  const modules = withTaxProviders([
    other,
    { resolve: TAX, dependencies: ["logger"], options: { providers: [avalara], extra: true } },
  ])

  assert.equal(modules.length, 2)
  assert.equal(modules[0], other)
  assert.equal(modules[1].options.extra, true)
  assert.deepEqual(modules[1].dependencies, ["logger", "query"])
  assert.deepEqual(
    modules[1].options.providers.map((provider) => provider.id),
    ["avalara", "waylo"]
  )
})
