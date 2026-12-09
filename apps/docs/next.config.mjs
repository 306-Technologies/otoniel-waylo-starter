import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { createMDX } from "fumadocs-mdx/next"

const withMDX = createMDX()

export default withMDX({
  reactStrictMode: true,
  output: "standalone",
  // The API reference reads docs/specs/openapi at runtime, outside this app.
  outputFileTracingRoot: resolve(dirname(fileURLToPath(import.meta.url)), "../.."),
  async redirects() {
    return [
      {
        source: "/docs/companies",
        destination: "/docs/b2b/companies",
        permanent: true,
      },
    ]
  },
})
