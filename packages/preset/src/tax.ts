import path from "node:path"

import type { ModuleRegistration } from "./runtime"

const TAX_MODULE = "@medusajs/medusa/tax"

// The provider reads the tax rules, products and tax regions through Query,
// which a provider only reaches as a declared module dependency.
const TAX_DEPENDENCIES = ["query"]

function taxProviders() {
  const plugin = path.dirname(require.resolve("@waylo-commerce/tax/package.json"))
  return [
    {
      resolve: path.join(plugin, ".medusa/server/src/providers/rules"),
      id: "waylo",
    },
  ]
}

const isTaxModule = (module: ModuleRegistration): boolean =>
  typeof module === "object" && "resolve" in module && module.resolve === TAX_MODULE

// Adds the tax rules provider (`tp_rules_waylo`, picked per tax region) to
// the project's tax module registration, or registers the module.
export function withTaxProviders(modules: ModuleRegistration[]): ModuleRegistration[] {
  const providers = taxProviders()
  if (!modules.some(isTaxModule)) {
    return [...modules, { resolve: TAX_MODULE, dependencies: TAX_DEPENDENCIES, options: { providers } }]
  }

  return modules.map((module) => {
    if (!isTaxModule(module) || typeof module !== "object") return module
    const options: { providers?: unknown } = module.options ?? {}
    const current: unknown[] = Array.isArray(options.providers) ? options.providers : []
    const missing = providers.filter(
      ({ id }) =>
        !current.some(
          (provider) => typeof provider === "object" && provider !== null && "id" in provider && provider.id === id
        )
    )
    const dependencies: string[] = "dependencies" in module && Array.isArray(module.dependencies) ? module.dependencies : []
    return {
      ...module,
      dependencies: [...new Set([...dependencies, ...TAX_DEPENDENCIES])],
      options: { ...options, providers: [...current, ...missing] },
    }
  })
}
