const assert = require("node:assert/strict")
const { test } = require("node:test")
const { withPaymentProviders } = require("../dist")

const PAYMENT = "@medusajs/medusa/payment"

test("registers the payment module with pay by invoice", () => {
  const [payment] = withPaymentProviders([])

  assert.equal(payment.resolve, PAYMENT)
  assert.deepEqual(
    payment.options.providers.map((provider) => provider.id),
    ["waylo-pay"]
  )
  assert.match(payment.options.providers[0].resolve, /waylo-pay\/\.medusa\/server\/src\/providers\/invoice$/)
})

test("doesn't register pay by invoice twice", () => {
  const [payment] = withPaymentProviders(withPaymentProviders([]))

  assert.deepEqual(
    payment.options.providers.map((provider) => provider.id),
    ["waylo-pay"]
  )
})

test("adds pay by invoice to a project's own payment module", () => {
  const stripe = { resolve: "@medusajs/medusa/payment-stripe", id: "stripe" }
  const other = { resolve: "@medusajs/medusa/file" }
  const modules = withPaymentProviders([
    other,
    { resolve: PAYMENT, options: { providers: [stripe], extra: true } },
  ])

  assert.equal(modules.length, 2)
  assert.equal(modules[0], other)
  assert.equal(modules[1].options.extra, true)
  assert.deepEqual(
    modules[1].options.providers.map((provider) => provider.id),
    ["stripe", "waylo-pay"]
  )
})

const AUTHORIZE_NET = {
  AUTHORIZE_NET_API_LOGIN_ID: "login",
  AUTHORIZE_NET_TRANSACTION_KEY: "key",
  AUTHORIZE_NET_SIGNATURE_KEY: "signature",
}

test("registers card and ACH beside pay by invoice when Authorize.net is configured", () => {
  const [payment] = withPaymentProviders([], AUTHORIZE_NET)
  const [invoice, gateway] = payment.options.providers

  assert.equal(invoice.id, "waylo-pay")
  assert.equal(gateway.id, "waylo-pay")
  assert.match(gateway.resolve, /waylo-pay\/\.medusa\/server\/src\/providers\/gateway$/)
  assert.deepEqual(gateway.options, {
    api_login_id: "login",
    transaction_key: "key",
    signature_key: "signature",
    environment: "sandbox",
    ach_capture: "immediate",
  })
  assert.deepEqual(payment.dependencies, ["wayloPay"])
})

test("doesn't register card and ACH twice", () => {
  const [payment] = withPaymentProviders(withPaymentProviders([], AUTHORIZE_NET), AUTHORIZE_NET)

  assert.equal(payment.options.providers.length, 2)
  assert.deepEqual(payment.dependencies, ["wayloPay"])
})

test("doesn't add pay by invoice when the project registers it by package subpath", () => {
  const own = { resolve: "@waylo-commerce/waylo-pay/providers/invoice", id: "waylo-pay" }
  const [payment] = withPaymentProviders([{ resolve: PAYMENT, options: { providers: [own] } }])

  assert.deepEqual(payment.options.providers, [own])
})

test("leaves card and ACH out without an Authorize.net login", () => {
  const [payment] = withPaymentProviders([], { AUTHORIZE_NET_TRANSACTION_KEY: "key" })

  assert.equal(payment.options.providers.length, 1)
  assert.equal(payment.dependencies, undefined)
})

test("refuses a partial Authorize.net configuration", () => {
  assert.throws(
    () => withPaymentProviders([], { AUTHORIZE_NET_API_LOGIN_ID: "login", AUTHORIZE_NET_TRANSACTION_KEY: "key" }),
    /AUTHORIZE_NET_SIGNATURE_KEY is not/
  )
  assert.throws(
    () => withPaymentProviders([], { ...AUTHORIZE_NET, AUTHORIZE_NET_ENVIRONMENT: "live" }),
    /sandbox or production/
  )
  assert.throws(
    () => withPaymentProviders([], { ...AUTHORIZE_NET, AUTHORIZE_NET_ACH_CAPTURE: "later" }),
    /immediate or deferred/
  )
})
