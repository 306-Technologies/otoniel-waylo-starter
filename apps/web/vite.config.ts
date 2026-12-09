import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { defineConfig, loadEnv } from "vite"

import checkEnvVariables from "./check-env-variables"

export default defineConfig(({ mode }) => {
  process.env = { ...loadEnv(mode, process.cwd(), ""), ...process.env }
  checkEnvVariables()

  return {
    envPrefix: ["VITE_", "NEXT_PUBLIC_"],
    resolve: { tsconfigPaths: true },
    server: { port: Number(process.env.WEB_PORT) || 8000, strictPort: true },
    ssr: { noExternal: ["@medusajs/ui"] },
    plugins: [tanstackStart(), nitro(), viteReact()],
  }
})
