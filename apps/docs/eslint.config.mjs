import { nextJsConfig } from "@waylo-commerce/eslint-config/next-js"

export default [
  ...nextJsConfig,
  { ignores: [".next/**", ".source/**", "next-env.d.ts"] },
]
