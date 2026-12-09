import path from "node:path"

import type { ModuleRegistration, RuntimeEnv } from "./runtime"

const PAYMENT_MODULE = "@medusajs/medusa/payment"

// The card and ACH providers record webhook deliveries in the plugin's own module.
const GATEWAY_DEPENDENCIES = ["wayloPay"]

const AUTHORIZE_NET_ENVIRONMENTS = ["sandbox", "production"]
const ACH_CAPTURE_MODES = ["immediate", "deferred"]

type ProviderRegistration = { resolve: string; id: string; options?: Record<string, string> }

function authorizeNetOptions(env: RuntimeEnv): Record<string, string> | null {
  const apiLoginId = env.AUTHORIZE_NET_API_LOGIN_ID?.trim()
  if (!apiLoginId) return null
  const required = {
    AUTHORIZE_NET_TRANSACTION_KEY: env.AUTHORIZE_NET_TRANSACTION_KEY?.trim(),
    AUTHORIZE_NET_SIGNATURE_KEY: env.AUTHORIZE_NET_SIGNATURE_KEY?.trim(),
  }
  const missing = Object.entries(required)
    .filter(([, value]) => !value)
    .map(([name]) => name)
  if (missing.length) {
    throw new Error(`AUTHORIZE_NET_API_LOGIN_ID is set but ${missing.join(" and ")} ${missing.length > 1 ? "are" : "is"} not`)
  }
  const environment = env.AUTHORIZE_NET_ENVIRONMENT?.trim() || "sandbox"
  if (!AUTHORIZE_NET_ENVIRONMENTS.includes(environment)) {
    throw new Error("AUTHORIZE_NET_ENVIRONMENT must be sandbox or production")
  }
  const achCapture = env.AUTHORIZE_NET_ACH_CAPTURE?.trim() || "immediate"
  if (!ACH_CAPTURE_MODES.includes(achCapture)) {
    throw new Error("AUTHORIZE_NET_ACH_CAPTURE must be immediate or deferred")
  }
  return {
    api_login_id: apiLoginId,
    transaction_key: required.AUTHORIZE_NET_TRANSACTION_KEY ?? "",
    signature_key: required.AUTHORIZE_NET_SIGNATURE_KEY ?? "",
    environment,
    ach_capture: achCapture,
  }
}

function wayloPayProviders(env: RuntimeEnv): ProviderRegistration[] {
  const plugin = path.dirname(require.resolve("@waylo-commerce/waylo-pay/package.json"))
  const providers: ProviderRegistration[] = [
    {
      resolve: path.join(plugin, ".medusa/server/src/providers/invoice"),
      id: "waylo-pay",
    },
  ]
  const gateway = authorizeNetOptions(env)
  if (gateway) {
    providers.push({
      resolve: path.join(plugin, ".medusa/server/src/providers/gateway"),
      id: "waylo-pay",
      options: gateway,
    })
  }
  return providers
}

const isPaymentModule = (module: ModuleRegistration): boolean =>
  typeof module === "object" && "resolve" in module && module.resolve === PAYMENT_MODULE

// Same id and same provider folder, whether the project resolves it by path or package subpath.
const isSameProvider = (provider: unknown, wanted: ProviderRegistration): boolean =>
  typeof provider === "object" &&
  provider !== null &&
  "id" in provider &&
  provider.id === wanted.id &&
  "resolve" in provider &&
  typeof provider.resolve === "string" &&
  path.basename(provider.resolve) === path.basename(wanted.resolve)

// Adds the Waylo Pay providers to the project's payment module registration, or registers the
// module. Pay by invoice is `pp_invoice_waylo-pay`; with Authorize.net configured, card and ACH
// are `pp_card_waylo-pay` and `pp_ach_waylo-pay`.
export function withPaymentProviders(modules: ModuleRegistration[], env: RuntimeEnv = {}): ModuleRegistration[] {
  const providers = wayloPayProviders(env)
  const dependencies = providers.some((provider) => provider.options) ? GATEWAY_DEPENDENCIES : []
  if (!modules.some(isPaymentModule)) {
    return [
      ...modules,
      {
        resolve: PAYMENT_MODULE,
        ...(dependencies.length ? { dependencies } : {}),
        options: { providers },
      },
    ]
  }

  return modules.map((module) => {
    if (!isPaymentModule(module) || typeof module !== "object") return module
    const options: { providers?: unknown } = module.options ?? {}
    const current: unknown[] = Array.isArray(options.providers) ? options.providers : []
    const missing = providers.filter((wanted) => !current.some((provider) => isSameProvider(provider, wanted)))
    const existing: string[] = "dependencies" in module && Array.isArray(module.dependencies) ? module.dependencies : []
    const merged = [...new Set([...existing, ...dependencies])]
    return {
      ...module,
      ...(merged.length ? { dependencies: merged } : {}),
      options: { ...options, providers: [...current, ...missing] },
    }
  })
}
