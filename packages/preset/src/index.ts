import path from "node:path"
import type { InputConfigWithArrayModules } from "@medusajs/framework/types"

import { withPaymentProviders } from "./payment"
import { runtimeModules, workerModeFrom, type RuntimeEnv } from "./runtime"
import { searchModules } from "./search"
import { withTaxProviders } from "./tax"

export { withPaymentProviders } from "./payment"
export { runtimeModules, workerModeFrom } from "./runtime"
export { searchModules } from "./search"
export { withTaxProviders } from "./tax"
export type { RuntimeEnv, WorkerMode } from "./runtime"

// Every core plugin, in dependency order. See ADR 0013.
export const CORE_PLUGINS = [
  "@waylo-commerce/b2b-settings",
  "@waylo-commerce/company",
  "@waylo-commerce/quote",
  "@waylo-commerce/approval",
  "@waylo-commerce/access-control",
  "@waylo-commerce/automation",
  "@waylo-commerce/cms-sync",
  "@waylo-commerce/mcp",
  "@waylo-commerce/search",
  "@waylo-commerce/import",
  "@waylo-commerce/waylo-pay",
  "@waylo-commerce/tax",
  "@waylo-commerce/catalog-rules",
  "@waylo-commerce/product-attributes",
  "@waylo-commerce/data-sync",
  "@waylo-commerce/invoices",
  "@waylo-commerce/quick-order",
  "@waylo-commerce/saved-carts",
] as const

// Resolved from this package, not the project, so a core plugin loads even
// when the project's package manager doesn't hoist the preset's dependencies.
// Admin extensions are different: Medusa loads them by package name
// (`@waylo-commerce/<plugin>/admin`) from the project root, so the project
// must hoist `@waylo-commerce/*` (`public-hoist-pattern[]=@waylo-commerce/*`
// in .npmrc). Checked on 2.22.0 with the company plugin's admin screens.
function resolveCorePlugin(name: string): string {
  return path.dirname(require.resolve(`${name}/package.json`))
}

// Libraries core plugin admin screens import that the dashboard doesn't
// pre-bundle. Without this, Vite finds them on first page load in development
// and re-bundles mid-session, which loads a second React ("reading 'useRef'").
const ADMIN_PREBUNDLED_DEPS = [
  "@waylo-commerce/admin-ui",
  "react-hook-form",
  "@hookform/resolvers/standard-schema",
  "zod",
]

export type WayloCommerceOptions = {
  env?: RuntimeEnv
}

export function withWayloCommerce(
  config: InputConfigWithArrayModules = {},
  { env = process.env }: WayloCommerceOptions = {}
): InputConfigWithArrayModules {
  const workerMode = config.projectConfig?.workerMode ?? workerModeFrom(env)
  if (workerMode !== "shared" && !env.REDIS_URL) {
    throw new Error(
      `Worker mode "${workerMode}" needs REDIS_URL, or events never reach the worker`
    )
  }

  const corePlugins = CORE_PLUGINS.map((name) => ({
    resolve: resolveCorePlugin(name),
    options: {},
  }))

  return {
    ...config,
    // Configurable admin tables (columns, saved views) need Medusa's view
    // configurations. A project can still turn it off in `featureFlags`.
    featureFlags: { view_configurations: true, ...config.featureFlags },
    projectConfig: config.projectConfig && { ...config.projectConfig, workerMode },
    plugins: [...corePlugins, ...(config.plugins ?? [])],
    modules: withTaxProviders(
      withPaymentProviders([
        ...runtimeModules(env),
        ...searchModules(env),
        ...(config.modules ?? []),
      ], env)
    ),
    admin: {
      ...config.admin,
      disable: config.admin?.disable ?? workerMode === "worker",
      vite: (vite) => {
        const base = config.admin?.vite ? config.admin.vite(vite) : {}

        return {
          ...base,
          optimizeDeps: {
            ...base.optimizeDeps,
            include: [
              ...(base.optimizeDeps?.include ?? []),
              ...ADMIN_PREBUNDLED_DEPS,
            ],
          },
        }
      },
    },
  }
}
