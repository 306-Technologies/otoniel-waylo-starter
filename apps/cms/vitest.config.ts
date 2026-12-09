import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    include: ["src/**/__tests__/*.unit.spec.ts"],
    testTimeout: 30_000,
  },
})
