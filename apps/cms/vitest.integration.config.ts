import { defineConfig } from "vitest/config"

// Integration tests need Postgres (DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD), like CI's job.
export default defineConfig({
  test: {
    include: ["src/**/__tests__/*.integration.spec.ts"],
    testTimeout: 60_000,
    hookTimeout: 120_000,
    fileParallelism: false,
  },
})
