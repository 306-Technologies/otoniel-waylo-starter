// Payload runs only the migrations listed in migrations/index.ts. A merge once dropped an entry,
// so a release would have skipped that migration while development (schema push) looked fine.
import { readdirSync } from "fs"
import { fileURLToPath } from "url"

import { describe, expect, it } from "vitest"

import { migrations } from "../migrations"

const folder = fileURLToPath(new URL("../migrations", import.meta.url))

describe("migrations index", () => {
  it("lists every migration file once, oldest first", () => {
    const files = readdirSync(folder)
      .filter((name) => name.endsWith(".ts") && name !== "index.ts")
      .map((name) => name.replace(/\.ts$/, ""))
      .sort()
    expect(migrations.map((migration) => migration.name)).toEqual(files)
  })
})
